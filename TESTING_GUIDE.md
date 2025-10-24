# Project Crest - Testing Guide

This guide provides comprehensive testing scenarios to validate the Chrome Built-in AI functionality and ensure the extension works properly.

## Prerequisites

### Chrome Setup
1. **Chrome Canary** (recommended) or latest Chrome Dev/Beta
2. **Enable AI Features**:
   - Navigate to `chrome://flags/#optimization-guide-on-device-model`
   - Set to "Enabled BypassPerfRequirement"
   - Restart Chrome
3. **Developer Mode**: Enable in `chrome://extensions/`

### Extension Installation
1. Clone repository: `git clone https://github.com/your-username/crest-builtin-ai.git`
2. Open `chrome://extensions/`
3. Click "Load unpacked" and select the `crest-builtin-ai` folder
4. Verify extension appears in extensions list

## Test Scenarios

### 1. Basic Functionality Test

**Objective**: Verify core AI-powered volume adjustment

**Steps**:
1. Open YouTube video with subtitles enabled (CC button)
2. Find video with action scenes (recommended: movie trailers, gaming videos)
3. Watch for subtitle text containing loud sound indicators
4. Observe volume automatically lowering during loud moments

**Expected Results**:
- Volume reduces when subtitles show: `[explosion]`, `[gunshot]`, `[crash]`, `BOOM!`
- Volume restores after 3 seconds
- No volume change for normal dialogue: `"Hello there"`, `"Nice weather"`

**Test Videos** (YouTube search suggestions):
- "Action movie trailer 2024"
- "Call of Duty gameplay"
- "Explosion sound effects"
- "Thunder and lightning sounds"

### 2. AI Classification Test

**Objective**: Validate Chrome AI's subtitle classification accuracy

**Test Subtitles**:

**Should Trigger Volume Reduction (YES responses)**:
- `[explosion sounds]`
- `[gunshot]`
- `[loud crash]`
- `[thunder rumbling]`
- `BOOM!`
- `[siren wailing]`
- `[screaming]`
- `[car crash]`

**Should NOT Trigger (NO responses)**:
- `Hello there`
- `[music playing softly]`
- `[door closes]`
- `[footsteps]`
- `Nice weather today`
- `[gentle rain]`
- `[whisper]`

**Testing Method**:
1. Open browser console (F12)
2. Look for log messages: `AI Classification - Input: "..." -> Output: "..." -> Loud: true/false`
3. Verify AI responses match expected behavior

### 3. Error Handling Test

**Objective**: Test graceful degradation when AI is unavailable

**Test Cases**:

**A. AI Disabled**:
1. Disable AI in `chrome://flags/#optimization-guide-on-device-model`
2. Restart Chrome and reload extension
3. Check console for degraded mode messages
4. Verify extension continues to work (subtitle detection still active)

**B. Service Worker Communication Failure**:
1. Open `chrome://extensions/`
2. Click "Inspect views: service worker" for Project Crest
3. In service worker console, run: `chrome.runtime.onMessage.removeListener()`
4. Test subtitle processing - should show retry attempts

**Expected Results**:
- Console shows: "Chrome AI unavailable, running in degraded mode"
- Extension continues subtitle detection
- No crashes or broken functionality

### 4. Performance Test

**Objective**: Verify smooth operation without performance impact

**Test Procedure**:
1. Open YouTube video with rapid subtitle changes
2. Monitor browser performance (Task Manager: Shift+Esc)
3. Check for memory leaks during 10+ minute session
4. Verify smooth video playback

**Performance Metrics**:
- AI response time: <200ms (check console logs)
- Memory usage: Stable over time
- CPU usage: Minimal impact
- Video playback: No stuttering or delays

### 5. YouTube Navigation Test

**Objective**: Test extension behavior across YouTube SPA navigation

**Test Steps**:
1. Start on YouTube homepage
2. Navigate to video with subtitles
3. Verify extension activates (check console: "Project Crest integration active")
4. Navigate to different video
5. Verify extension reinitializes properly
6. Test back/forward browser navigation

**Expected Results**:
- Extension works on each new video
- No duplicate event listeners
- Clean state reset between videos
- Console shows reinitialization messages

### 6. Edge Cases Test

**Objective**: Test robustness with unusual scenarios

**Test Cases**:

**A. No Subtitles Available**:
- Open video without subtitles
- Verify no errors in console
- Extension should remain inactive but ready

**B. Subtitle Format Variations**:
- Test with auto-generated captions
- Test with manual captions
- Test with different languages
- Test with styled captions

**C. Video Element Changes**:
- Test with embedded videos
- Test with playlist autoplay
- Test with theater mode toggle
- Test with fullscreen mode

**D. Rapid Subtitle Changes**:
- Find video with fast-paced dialogue
- Verify debouncing prevents excessive AI calls
- Check for cache hits in console logs

## Debugging Guide

### Console Messages to Monitor

**Service Worker Console** (`chrome://extensions/` → Inspect views):
```
✅ "Chrome AI session initialized successfully"
✅ "AI Classification - Input: '[explosion]' -> Output: 'YES' -> Loud: true"
⚠️ "Chrome AI unavailable, running in degraded mode"
```

**Content Script Console** (F12 on YouTube page):
```
✅ "Project Crest integration active"
✅ "New subtitle detected: [explosion]"
✅ "Lowering volume from 0.8 to 0.24"
✅ "Restoring volume to 0.8"
```

### Common Issues and Solutions

**Issue**: "Chrome AI not available"
- **Solution**: Enable AI flags and restart Chrome
- **Check**: `chrome://flags/#optimization-guide-on-device-model`

**Issue**: Extension not loading
- **Solution**: Verify manifest.json syntax and permissions
- **Check**: Extension errors in `chrome://extensions/`

**Issue**: No volume changes
- **Solution**: Ensure video has subtitles enabled (CC button)
- **Check**: Console for subtitle detection messages

**Issue**: Volume stuck at low level
- **Solution**: Refresh page to reset volume state
- **Check**: Console for volume restoration messages

## Success Criteria

### For Users
- [ ] Extension loads without errors
- [ ] AI classification works for test subtitles
- [ ] Volume adjustments are smooth and timely
- [ ] Extension handles errors gracefully
- [ ] Performance impact is minimal
- [ ] Works across different YouTube videos

### For Developers
- [ ] All console messages appear as expected
- [ ] AI session initializes successfully
- [ ] Subtitle detection works with multiple strategies
- [ ] Message passing between components functions
- [ ] Cleanup and state management work properly
- [ ] Extension survives YouTube navigation

## Reporting Issues

When reporting issues, please include:
1. Chrome version and flags configuration
2. Console error messages (both content script and service worker)
3. Steps to reproduce
4. Expected vs actual behavior
5. YouTube video URL (if relevant)

## Performance Benchmarks

**Target Metrics**:
- AI initialization: <2 seconds
- Subtitle classification: <200ms
- Volume animation: 200-300ms
- Memory usage: <10MB additional
- CPU impact: <5% during active use

Use Chrome DevTools Performance tab to measure and validate these metrics during testing.