// Project Crest - Content Script for YouTube Integration
// Handles subtitle detection, volume control, and communication with service worker

class CrestYouTubeIntegration {
    constructor() {
        this.subtitleObserver = null;
        this.videoElement = null;
        this.lastSubtitleText = '';
        this.isActive = false;
        this.retryCount = 0;
        this.maxRetries = 5;
        this.initializationDelay = 1000; // ms

        // Volume control state
        this.originalVolume = null;
        this.restoreTimer = null;
        this.isVolumeAdjusted = false;

        // AI status tracking
        this.aiAvailable = false;
        this.aiErrorMessage = null;
        this.degradedModeNotified = false;

        // Subtitle selectors (multiple strategies for robustness)
        this.subtitleSelectors = [
            '.ytp-caption-segment',           // Primary subtitle segments
            '.captions-text',                 // Alternative caption text
            '.ytp-caption-window-container .ytp-caption-segment', // Nested segments
            '[class*="caption"] [class*="segment"]', // Generic caption segments
            '.html5-captions-text',           // Legacy HTML5 captions
        ];

        this.init();
        this.setupMessageListener();
    }

    // Initialize the integration with retry logic
    async init() {
        console.log('Initializing Project Crest YouTube integration...');

        // Wait for page to be ready
        if (document.readyState !== 'complete') {
            window.addEventListener('load', () => this.init());
            return;
        }

        // Initialize with delay to handle YouTube SPA
        setTimeout(() => {
            this.setupIntegration();
        }, this.initializationDelay);
    }

    // Set up the main integration components
    async setupIntegration() {
        try {
            // Find video element
            await this.findVideoElement();

            // Set up subtitle monitoring
            this.setupSubtitleMonitoring();

            // Initialize service worker communication
            await this.initializeServiceWorker();

            this.isActive = true;
            console.log('Project Crest integration active');

        } catch (error) {
            console.error('Error setting up integration:', error);
            this.handleInitializationError();
        }
    }

    // Find and monitor video element
    async findVideoElement() {
        const videoSelectors = [
            'video.html5-main-video',  // Primary YouTube video
            'video[src]',              // Any video with src
            'video'                    // Fallback to any video
        ];

        for (const selector of videoSelectors) {
            this.videoElement = document.querySelector(selector);
            if (this.videoElement) {
                console.log('Found video element:', selector);
                return;
            }
        }

        throw new Error('Video element not found');
    }

    // Set up subtitle monitoring with multiple strategies
    setupSubtitleMonitoring() {
        console.log('Setting up subtitle monitoring...');

        // Strategy 1: Direct subtitle container observation
        this.observeSubtitleContainer();

        // Strategy 2: Document-wide mutation observation for dynamic content
        this.observeDocumentChanges();

        // Strategy 3: Periodic subtitle checking as fallback
        this.startPeriodicSubtitleCheck();
    }

    // Primary subtitle observation strategy
    observeSubtitleContainer() {
        const subtitleContainer = this.findSubtitleContainer();

        if (subtitleContainer) {
            console.log('Found subtitle container, setting up observer');

            this.subtitleObserver = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'childList' || mutation.type === 'characterData') {
                        this.checkForSubtitleChanges();
                    }
                });
            });

            this.subtitleObserver.observe(subtitleContainer, {
                childList: true,
                subtree: true,
                characterData: true
            });
        }
    }

    // Find subtitle container using multiple selectors
    findSubtitleContainer() {
        const containerSelectors = [
            '.ytp-caption-window-container',
            '.captions-renderer',
            '.html5-captions-container',
            '[class*="caption"][class*="container"]'
        ];

        for (const selector of containerSelectors) {
            const container = document.querySelector(selector);
            if (container) {
                console.log('Found subtitle container:', selector);
                return container;
            }
        }

        console.log('No subtitle container found');
        return null;
    }

    // Document-wide observation for dynamic subtitle elements
    observeDocumentChanges() {
        const documentObserver = new MutationObserver((mutations) => {
            let shouldCheck = false;

            mutations.forEach((mutation) => {
                // Check if subtitle-related elements were added
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            const element = node;
                            if (this.isSubtitleRelated(element)) {
                                shouldCheck = true;
                            }
                        }
                    });
                }
            });

            if (shouldCheck) {
                this.checkForSubtitleChanges();
            }
        });

        documentObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // Check if element is subtitle-related
    isSubtitleRelated(element) {
        const className = element.className || '';
        const id = element.id || '';

        const subtitleKeywords = ['caption', 'subtitle', 'ytp-caption'];

        return subtitleKeywords.some(keyword =>
            className.includes(keyword) || id.includes(keyword)
        );
    }

    // Periodic subtitle checking as fallback
    startPeriodicSubtitleCheck() {
        this.subtitleCheckInterval = setInterval(() => {
            if (this.isActive) {
                this.checkForSubtitleChanges();

                // Also check if we need to re-establish observers
                if (!this.subtitleObserver) {
                    console.log('Subtitle observer lost, attempting to re-establish...');
                    this.observeSubtitleContainer();
                }
            }
        }, 500); // Check every 500ms
    }

    // Enhanced subtitle detection with multiple fallback strategies
    retrySubtitleDetection() {
        console.log('Retrying subtitle detection with enhanced strategies...');

        // Strategy 1: Try alternative selectors
        const alternativeSelectors = [
            '.ytp-caption-segment span',
            '.captions-text span',
            '[role="text"]',
            '.ytp-caption-window-container span',
            '.html5-captions-text span'
        ];

        for (const selector of alternativeSelectors) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
                console.log('Found subtitles with alternative selector:', selector);
                this.subtitleSelectors.unshift(selector); // Add to front of array
                return true;
            }
        }

        // Strategy 2: Look for any text content in caption containers
        const containers = document.querySelectorAll('[class*="caption"], [class*="subtitle"]');
        for (const container of containers) {
            const text = container.textContent?.trim();
            if (text && text.length > 2) {
                console.log('Found subtitle text in container:', text);
                return true;
            }
        }

        return false;
    }

    // Handle subtitle detection failures
    handleSubtitleDetectionFailure() {
        console.warn('Subtitle detection failed, implementing fallback strategies...');

        // Try enhanced detection
        if (this.retrySubtitleDetection()) {
            console.log('Subtitle detection recovered with fallback strategy');
            return;
        }

        // If all else fails, continue monitoring for subtitle elements to appear
        console.log('No subtitles detected, continuing to monitor for changes...');
    }

    // Check for subtitle text changes
    checkForSubtitleChanges() {
        const currentText = this.extractSubtitleText();

        if (currentText && currentText !== this.lastSubtitleText) {
            console.log('New subtitle detected:', currentText);
            this.lastSubtitleText = currentText;
            this.processSubtitleWithRetry(currentText);
        }
    }

    // Extract subtitle text using multiple strategies
    extractSubtitleText() {
        for (const selector of this.subtitleSelectors) {
            const elements = document.querySelectorAll(selector);

            if (elements.length > 0) {
                // Combine text from all subtitle segments
                const textParts = Array.from(elements)
                    .map(el => el.textContent?.trim())
                    .filter(text => text && text.length > 0);

                if (textParts.length > 0) {
                    const combinedText = textParts.join(' ');
                    return this.cleanSubtitleText(combinedText);
                }
            }
        }

        return '';
    }

    // Clean and normalize subtitle text
    cleanSubtitleText(text) {
        if (!text) return '';

        // Remove extra whitespace and normalize
        return text.trim().replace(/\s+/g, ' ');
    }

    // Process subtitle by sending to service worker (legacy method)
    async processSubtitle(subtitleText) {
        return this.processSubtitleWithRetry(subtitleText);
    }

    // Enhanced subtitle processing with retry logic
    async processSubtitleWithRetry(subtitleText) {
        if (!subtitleText || subtitleText.length < 2) return;

        try {
            console.log('Processing subtitle with retry:', subtitleText);

            const response = await this.sendMessageWithRetry({
                type: 'CLASSIFY_SUBTITLE',
                subtitleText: subtitleText,
                timestamp: Date.now()
            });

            if (response && response.type === 'VOLUME_COMMAND') {
                this.handleVolumeCommand(response);
            } else if (response && response.type === 'ERROR') {
                console.error('Service worker returned error:', response.message);
            }

        } catch (error) {
            console.error('Error processing subtitle after retries:', error);
            // Continue without AI processing - extension still works for manual volume control
        }
    }

    // Handle volume commands from service worker
    handleVolumeCommand(command) {
        if (!this.videoElement) {
            console.warn('No video element found for volume control');
            return;
        }

        console.log('Handling volume command:', command);

        switch (command.action) {
            case 'LOWER_VOLUME':
                this.lowerVolume();
                break;
            case 'RESTORE_VOLUME':
                this.restoreVolume();
                break;
            case 'NO_ACTION':
                // Do nothing, but log for debugging
                console.log('No volume action needed for subtitle:', command.originalText);
                break;
            default:
                console.warn('Unknown volume command:', command.action);
        }
    }

    // Lower video volume with smooth transition
    lowerVolume() {
        try {
            // Re-find video element if needed
            if (!this.videoElement || !document.contains(this.videoElement)) {
                this.findVideoElement();
            }

            if (!this.videoElement) {
                console.warn('Cannot lower volume: video element not found');
                return;
            }

            // Check if volume control is allowed
            if (this.videoElement.volume === undefined) {
                console.warn('Volume control not available on this video element');
                return;
            }

            // Prevent conflicting adjustments
            if (this.isVolumeAdjusted) {
                console.log('Volume already adjusted, skipping duplicate adjustment');
                return;
            }

            // Store original volume if not already stored
            if (this.originalVolume === null) {
                this.originalVolume = this.videoElement.volume;
                console.log('Stored original volume:', this.originalVolume);
            }

            // Calculate target volume (30% of current, minimum 0.1)
            const currentVolume = this.videoElement.volume;
            const targetVolume = Math.max(0.1, currentVolume * 0.3);

            console.log(`Lowering volume from ${currentVolume} to ${targetVolume}`);

            // Apply volume change with smooth transition
            this.animateVolumeChange(currentVolume, targetVolume, 200);

            // Set restore timer
            this.scheduleVolumeRestore();
            this.isVolumeAdjusted = true;

        } catch (error) {
            console.error('Error lowering volume:', error);
            this.handleVolumeControlError(error);
        }
    }

    // Restore original volume
    restoreVolume() {
        try {
            // Re-find video element if needed
            if (!this.videoElement || !document.contains(this.videoElement)) {
                this.findVideoElement();
            }

            if (!this.videoElement) {
                console.warn('Cannot restore volume: video element not found');
                this.resetVolumeState();
                return;
            }

            if (this.originalVolume === null) {
                console.log('No original volume stored, skipping restore');
                return;
            }

            console.log(`Restoring volume to ${this.originalVolume}`);

            // Clear any existing restore timer
            if (this.restoreTimer) {
                clearTimeout(this.restoreTimer);
                this.restoreTimer = null;
            }

            // Animate back to original volume
            this.animateVolumeChange(this.videoElement.volume, this.originalVolume, 300);

            // Clear stored original volume
            this.resetVolumeState();

        } catch (error) {
            console.error('Error restoring volume:', error);
            this.handleVolumeControlError(error);
            this.resetVolumeState();
        }
    }

    // Reset volume control state
    resetVolumeState() {
        this.originalVolume = null;
        this.isVolumeAdjusted = false;
        if (this.restoreTimer) {
            clearTimeout(this.restoreTimer);
            this.restoreTimer = null;
        }
    }

    // Handle volume control errors
    handleVolumeControlError(error) {
        console.error('Volume control error:', error.message);

        // Reset state to prevent stuck adjustments
        this.resetVolumeState();

        // Try to re-find video element for next time
        setTimeout(() => {
            this.findVideoElement();
        }, 1000);
    }

    // Animate volume change for smooth transitions
    animateVolumeChange(fromVolume, toVolume, duration) {
        const startTime = Date.now();
        const volumeDiff = toVolume - fromVolume;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Use easing function for smooth transition
            const easedProgress = this.easeInOutQuad(progress);
            const currentVolume = fromVolume + (volumeDiff * easedProgress);

            this.videoElement.volume = Math.max(0, Math.min(1, currentVolume));

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    // Easing function for smooth animations
    easeInOutQuad(t) {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }

    // Schedule automatic volume restoration
    scheduleVolumeRestore() {
        // Clear existing timer
        if (this.restoreTimer) {
            clearTimeout(this.restoreTimer);
        }

        // Restore volume after 3 seconds
        this.restoreTimer = setTimeout(() => {
            this.restoreVolume();
        }, 3000);
    }

    // Handle initialization errors with retry
    handleInitializationError() {
        this.retryCount++;

        if (this.retryCount < this.maxRetries) {
            console.log(`Retrying initialization (${this.retryCount}/${this.maxRetries})...`);
            setTimeout(() => {
                this.setupIntegration();
            }, this.initializationDelay * this.retryCount);
        } else {
            console.error('Max retries reached, integration failed');
        }
    }

    // Initialize communication with service worker
    async initializeServiceWorker() {
        try {
            const response = await chrome.runtime.sendMessage({
                type: 'INITIALIZE_AI'
            });

            console.log('Service worker initialization response:', response);

            if (response && response.success) {
                console.log('AI initialized successfully in service worker');
            } else {
                console.warn('AI initialization failed in service worker');
            }

        } catch (error) {
            console.warn('Service worker communication failed:', error);
            // Continue without service worker - extension will work in degraded mode
        }
    }

    // Send message to service worker with retry logic
    async sendMessageWithRetry(message, maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const response = await chrome.runtime.sendMessage(message);
                return response;
            } catch (error) {
                console.warn(`Message send attempt ${attempt} failed:`, error);

                if (attempt === maxRetries) {
                    throw error;
                }

                // Wait before retry
                await new Promise(resolve => setTimeout(resolve, 100 * attempt));
            }
        }
    }

    // Cleanup observers and state
    // Set up message listener for service worker communication
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message.type === 'AI_STATUS_UPDATE') {
                this.handleAIStatusUpdate(message);
            }
            return false;
        });
    }

    // Handle AI status updates from service worker
    handleAIStatusUpdate(message) {
        this.aiAvailable = message.aiAvailable;
        this.aiErrorMessage = message.errorMessage;

        console.log('AI Status Update:', {
            available: this.aiAvailable,
            error: this.aiErrorMessage
        });

        if (!this.aiAvailable && !this.degradedModeNotified) {
            this.notifyDegradedMode();
            this.degradedModeNotified = true;
        }
    }

    // Notify user about degraded mode
    notifyDegradedMode() {
        console.warn('Project Crest running in degraded mode - AI features unavailable');
        console.warn('Error:', this.aiErrorMessage);

        // Create a subtle notification (could be enhanced with UI)
        if (this.aiErrorMessage && this.aiErrorMessage.includes('chrome://flags')) {
            console.info('To enable AI features, visit chrome://flags/#optimization-guide-on-device-model');
        }
    }

    // Check if AI processing should be attempted
    shouldProcessWithAI() {
        return this.aiAvailable && this.isActive;
    }

    cleanup() {
        if (this.subtitleObserver) {
            this.subtitleObserver.disconnect();
            this.subtitleObserver = null;
        }

        // Clear volume restore timer
        if (this.restoreTimer) {
            clearTimeout(this.restoreTimer);
            this.restoreTimer = null;
        }

        // Clear subtitle check interval
        if (this.subtitleCheckInterval) {
            clearInterval(this.subtitleCheckInterval);
            this.subtitleCheckInterval = null;
        }

        this.isActive = false;
        this.degradedModeNotified = false;
        console.log('Project Crest integration cleaned up');
    }
}

// Handle YouTube SPA navigation
let crestIntegration = null;

function initializeCrest() {
    // Clean up existing integration
    if (crestIntegration) {
        crestIntegration.cleanup();
    }

    // Create new integration
    crestIntegration = new CrestYouTubeIntegration();
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeCrest);
} else {
    initializeCrest();
}

// Handle YouTube SPA navigation
let lastUrl = location.href;
new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
        lastUrl = url;
        console.log('YouTube navigation detected, reinitializing...');
        setTimeout(initializeCrest, 1000); // Delay for page to load
    }
}).observe(document, { subtree: true, childList: true });

console.log('Project Crest content script loaded');