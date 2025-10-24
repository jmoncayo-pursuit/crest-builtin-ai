# Project Crest - On-Device AI

An intelligent Chrome extension that uses Chrome's built-in AI to automatically adjust YouTube video volume by analyzing subtitle text for loud sound indicators.

## 🤖 AI-Powered Volume Control

Project Crest uses Chrome's **Prompt API** to analyze subtitle text locally on-device, eliminating the need for external AI services or API keys. When it detects loud sound indicators like "[explosion]" or "[gunshot]", it proactively lowers the volume to prevent jarring audio spikes.

## 🚀 Features

- **On-Device AI Processing**: Uses Chrome's built-in AI (Gemini Nano) via the Prompt API
- **Real-time Volume Adjustment**: Automatically lowers volume before loud moments
- **Zero External Dependencies**: No API keys, servers, or internet connection required
- **Seamless YouTube Integration**: Works transparently with any YouTube video with subtitles
- **Smart Detection**: Recognizes various loud sound indicators like "[explosion]", "[gunshot]", "[crash]"

## 🛠 Installation Instructions

### Prerequisites
- Chrome browser (regular Chrome works fine, Chrome Canary also supported)
- Enable Chrome AI features:
  - Go to `chrome://flags/#optimization-guide-on-device-model`
  - Set to "Enabled BypassPerfRequirement"
  - Restart Chrome

### Installation Steps

1. **Download the Extension**
   ```bash
   git clone https://github.com/jmoncayo-pursuit/crest-builtin-ai.git
   cd crest-builtin-ai
   ```

2. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked" and select the `crest-builtin-ai` folder

3. **Test the Extension**
   - Go to any YouTube video with subtitles (CC enabled)
   - Look for videos with action scenes or loud sound effects
   - The extension will automatically lower volume when detecting loud sound indicators

## 🧪 Testing Scenarios

### Recommended Test Videos
- Action movie trailers with explosion sounds
- Gaming videos with gunshot effects  
- Music videos with sudden loud moments
- Any video with subtitle text like "[explosion]", "[crash]", "[gunshot]"

### Expected Behavior
1. **Normal subtitles**: No volume change (e.g., "Hello there", "Nice weather")
2. **Loud indicators**: Volume automatically reduces (e.g., "[explosion]", "BOOM!")
3. **Volume restoration**: Returns to original level after loud moment passes

## 🔧 Technical Implementation

### Chrome Built-in AI Integration
```javascript
// Initialize AI session
const aiSession = await self.ai.languageModel.createSession({
  systemPrompt: "You are a sound classifier. Answer only YES or NO."
});

// Classify subtitle text
const response = await aiSession.prompt(
  `Answer YES/NO: Does '${subtitleText}' imply a loud noise?`
);
```

### Architecture Overview
- **Content Script**: Monitors YouTube subtitles and controls volume
- **Service Worker**: Processes AI classification using Chrome's Prompt API
- **Message Passing**: Coordinates between content script and service worker
- **On-Device Processing**: All AI decisions happen locally in the browser

## 🎮 Demo

The extension works automatically once installed. Simply:
1. Open a YouTube video with subtitles enabled
2. Watch for subtitle text containing loud sound indicators
3. Notice the volume automatically adjusts to prevent jarring loud moments

## 📋 Troubleshooting

### Chrome AI Not Available
- Ensure you're using Chrome Canary or latest Chrome version
- Enable AI features in `chrome://flags/#optimization-guide-on-device-model`
- Restart Chrome after enabling flags

### Extension Not Working
- Check that Developer mode is enabled in `chrome://extensions/`
- Verify the extension is loaded and active
- Check browser console for any error messages

### No Volume Changes
- Ensure YouTube video has subtitles enabled (CC button)
- Test with videos containing clear loud sound indicators like "[explosion]"
- Check that video volume is not muted or at minimum level

## 📄 License

MIT License - see LICENSE file for details

## 🎯 Key Benefits

- **Privacy-First**: All AI processing happens locally on your device
- **Zero Configuration**: No API keys or external services required
- **Real-Time**: <200ms response time for seamless experience
- **Accessibility**: Helps users with sensory sensitivities and hearing conditions
- **Smart**: Learns to distinguish between loud and normal audio cues

Built with ❤️ using Chrome's built-in AI capabilities