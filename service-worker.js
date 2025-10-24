// Project Crest - Service Worker with Chrome Built-in AI
// Handles AI session management and subtitle classification

class CrestAIService {
    constructor() {
        this.aiSession = null;
        this.aiAvailable = false;
        this.isInitializing = false;
        this.initializationPromise = null;
    }

    // Initialize Chrome AI session with error handling
    async initializeAI() {
        if (this.isInitializing) {
            return this.initializationPromise;
        }

        this.isInitializing = true;
        this.initializationPromise = this._performInitialization();

        try {
            await this.initializationPromise;
        } finally {
            this.isInitializing = false;
        }

        return this.aiAvailable;
    }

    async _performInitialization() {
        try {
            // Check if Chrome AI is available
            if (!self.ai) {
                throw new Error('Chrome AI API not available - ensure you are using Chrome Canary with AI features enabled');
            }

            if (!self.ai.languageModel) {
                throw new Error('Chrome AI Language Model not available - check chrome://flags/#optimization-guide-on-device-model');
            }

            console.log('Initializing Chrome AI session...');

            // Create AI session with optimized configuration
            this.aiSession = await self.ai.languageModel.createSession({
                systemPrompt: "You are a sound classifier for video subtitles. Respond only YES or NO to indicate if the text describes a loud sound that would startle viewers.",
                temperature: 0.1,
                topK: 1
            });

            this.aiAvailable = true;
            console.log('Chrome AI session initialized successfully');

            // Notify content scripts that AI is available
            this.notifyAIStatus(true);

        } catch (error) {
            console.warn('Chrome AI unavailable, running in degraded mode:', error.message);
            this.aiAvailable = false;
            this.aiSession = null;

            // Notify content scripts about AI unavailability
            this.notifyAIStatus(false, error.message);
        }
    }

    // Notify content scripts about AI availability status
    async notifyAIStatus(available, errorMessage = null) {
        try {
            const tabs = await chrome.tabs.query({ url: '*://*.youtube.com/*' });

            for (const tab of tabs) {
                chrome.tabs.sendMessage(tab.id, {
                    type: 'AI_STATUS_UPDATE',
                    aiAvailable: available,
                    errorMessage: errorMessage,
                    timestamp: Date.now()
                }).catch(error => {
                    // Ignore errors for tabs that don't have content script loaded
                    console.log('Could not notify tab', tab.id, ':', error.message);
                });
            }
        } catch (error) {
            console.warn('Error notifying AI status:', error);
        }
    }

    // Check AI availability without initializing
    checkAIAvailability() {
        const hasAI = !!(self.ai && self.ai.languageModel);
        const status = {
            hasAPI: !!self.ai,
            hasLanguageModel: !!(self.ai && self.ai.languageModel),
            sessionActive: !!this.aiSession,
            available: this.aiAvailable
        };

        console.log('AI Availability Check:', status);
        return status;
    }

    // Classify subtitle text using Chrome AI
    async classifySubtitle(subtitleText) {
        if (!this.aiAvailable || !this.aiSession) {
            console.log('AI not available, skipping classification for:', subtitleText);
            return false;
        }

        try {
            const prompt = `Answer YES/NO: Does '${subtitleText}' imply a loud noise?`;
            console.log('Classifying subtitle:', subtitleText);

            const response = await this.aiSession.prompt(prompt);
            const isLoud = response.trim().toUpperCase() === 'YES';

            console.log(`AI Classification - Input: "${subtitleText}" -> Output: "${response}" -> Loud: ${isLoud}`);
            return isLoud;

        } catch (error) {
            console.error('Error during AI classification:', error);
            return false;
        }
    }

    // Cleanup AI session
    async cleanup() {
        if (this.aiSession) {
            try {
                await this.aiSession.destroy();
                console.log('AI session cleaned up');
            } catch (error) {
                console.warn('Error cleaning up AI session:', error);
            }
            this.aiSession = null;
            this.aiAvailable = false;
        }
    }
}

// Global AI service instance
const aiService = new CrestAIService();

// Initialize AI when service worker starts
chrome.runtime.onStartup.addListener(async () => {
    console.log('Service worker starting up, initializing AI...');
    await aiService.initializeAI();
});

chrome.runtime.onInstalled.addListener(async () => {
    console.log('Extension installed, initializing AI...');
    await aiService.initializeAI();
});

// Handle extension suspension/cleanup
self.addEventListener('beforeunload', () => {
    aiService.cleanup();
});

// Export for testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CrestAIService };
}

// Subtitle classification with caching and debouncing
class SubtitleClassifier {
    constructor(aiService) {
        this.aiService = aiService;
        this.classificationCache = new Map();
        this.processingQueue = new Set();
        this.debounceTimers = new Map();
        this.cacheMaxSize = 100;
        this.debounceDelay = 300; // ms
    }

    // Classify subtitle with caching and debouncing
    async classifyWithOptimization(subtitleText, tabId) {
        // Clean and normalize text
        const cleanText = this.cleanSubtitleText(subtitleText);
        if (!cleanText) return false;

        // Check cache first
        if (this.classificationCache.has(cleanText)) {
            console.log('Cache hit for:', cleanText);
            return this.classificationCache.get(cleanText);
        }

        // Debounce rapid requests
        const debounceKey = `${tabId}-${cleanText}`;
        if (this.debounceTimers.has(debounceKey)) {
            clearTimeout(this.debounceTimers.get(debounceKey));
        }

        return new Promise((resolve) => {
            const timer = setTimeout(async () => {
                this.debounceTimers.delete(debounceKey);

                // Avoid duplicate processing
                if (this.processingQueue.has(cleanText)) {
                    resolve(false);
                    return;
                }

                this.processingQueue.add(cleanText);

                try {
                    const result = await this.aiService.classifySubtitle(cleanText);

                    // Cache the result
                    this.addToCache(cleanText, result);

                    resolve(result);
                } catch (error) {
                    console.error('Classification error:', error);
                    resolve(false);
                } finally {
                    this.processingQueue.delete(cleanText);
                }
            }, this.debounceDelay);

            this.debounceTimers.set(debounceKey, timer);
        });
    }

    // Clean and normalize subtitle text
    cleanSubtitleText(text) {
        if (!text || typeof text !== 'string') return '';

        // Remove extra whitespace and normalize
        const cleaned = text.trim().toLowerCase();

        // Skip very short or empty text
        if (cleaned.length < 2) return '';

        // Skip common non-content indicators
        const skipPatterns = [
            /^[\s\-_\.]+$/,  // Only punctuation/whitespace
            /^\d+:\d+$/,     // Timestamps
            /^cc$/,          // Closed caption indicator
        ];

        for (const pattern of skipPatterns) {
            if (pattern.test(cleaned)) return '';
        }

        return cleaned;
    }

    // Add result to cache with size management
    addToCache(text, result) {
        // Manage cache size
        if (this.classificationCache.size >= this.cacheMaxSize) {
            const firstKey = this.classificationCache.keys().next().value;
            this.classificationCache.delete(firstKey);
        }

        this.classificationCache.set(text, result);
    }

    // Clear cache and processing state
    cleanup() {
        this.classificationCache.clear();
        this.processingQueue.clear();

        // Clear any pending debounce timers
        for (const timer of this.debounceTimers.values()) {
            clearTimeout(timer);
        }
        this.debounceTimers.clear();
    }
}

// Global classifier instance
const subtitleClassifier = new SubtitleClassifier(aiService);

// Message passing interface for content script communication
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Service worker received message:', message);

    // Handle subtitle classification requests
    if (message.type === 'CLASSIFY_SUBTITLE') {
        handleSubtitleClassification(message, sender, sendResponse);
        return true; // Keep message channel open for async response
    }

    // Handle AI status requests
    if (message.type === 'GET_AI_STATUS') {
        sendResponse({
            type: 'AI_STATUS_RESPONSE',
            aiAvailable: aiService.aiAvailable,
            timestamp: Date.now()
        });
        return false;
    }

    // Handle initialization requests
    if (message.type === 'INITIALIZE_AI') {
        handleAIInitialization(sendResponse);
        return true; // Keep message channel open for async response
    }

    console.warn('Unknown message type:', message.type);
    return false;
});

// Handle subtitle classification with AI
async function handleSubtitleClassification(message, sender, sendResponse) {
    try {
        const { subtitleText, timestamp } = message;
        const tabId = sender.tab?.id || 'unknown';

        console.log(`Processing subtitle from tab ${tabId}:`, subtitleText);

        // Ensure AI is initialized
        if (!aiService.aiAvailable) {
            console.log('AI not available, attempting initialization...');
            await aiService.initializeAI();
        }

        // Classify the subtitle text
        const isLoud = await subtitleClassifier.classifyWithOptimization(subtitleText, tabId);

        // Send volume command if loud sound detected
        const response = {
            type: 'VOLUME_COMMAND',
            action: isLoud ? 'LOWER_VOLUME' : 'NO_ACTION',
            originalText: subtitleText,
            timestamp: Date.now(),
            processingTime: Date.now() - timestamp
        };

        console.log('Sending response:', response);
        sendResponse(response);

    } catch (error) {
        console.error('Error handling subtitle classification:', error);

        // Send error response
        sendResponse({
            type: 'ERROR',
            message: error.message,
            timestamp: Date.now()
        });
    }
}

// Handle AI initialization requests
async function handleAIInitialization(sendResponse) {
    try {
        console.log('Initializing AI on request...');
        const success = await aiService.initializeAI();

        sendResponse({
            type: 'INITIALIZATION_RESPONSE',
            success: success,
            aiAvailable: aiService.aiAvailable,
            timestamp: Date.now()
        });

    } catch (error) {
        console.error('Error during AI initialization:', error);

        sendResponse({
            type: 'INITIALIZATION_RESPONSE',
            success: false,
            aiAvailable: false,
            error: error.message,
            timestamp: Date.now()
        });
    }
}

// Handle tab updates and cleanup
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    // Clean up processing state when tab navigates
    if (changeInfo.status === 'loading' && tab.url?.includes('youtube.com')) {
        console.log('YouTube tab navigating, cleaning up state for tab:', tabId);
        // Clear any pending operations for this tab
        subtitleClassifier.cleanup();
    }
});

// Handle tab removal
chrome.tabs.onRemoved.addListener((tabId) => {
    console.log('Tab removed, cleaning up state for tab:', tabId);
    subtitleClassifier.cleanup();
});

console.log('Project Crest service worker loaded successfully');