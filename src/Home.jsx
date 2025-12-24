import React, { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { EmotionDeepDialogue, TongYiqianwenDetector } from './AIDeepDailog.jsx';
import { t, setLanguage, getLanguage } from './i18n';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function Home() {
  const location = useLocation();
  
  // Load persisted emotion from localStorage
  const loadPersistedEmotion = () => {
    try {
      const saved = localStorage.getItem('homeEmotion');
      return saved || '';
    } catch (error) {
      console.error('Error loading persisted emotion:', error);
      return '';
    }
  };

  // Save emotion to localStorage
  const saveEmotion = (emotionValue) => {
    try {
      if (emotionValue) {
        localStorage.setItem('homeEmotion', emotionValue);
      } else {
        localStorage.removeItem('homeEmotion');
      }
    } catch (error) {
      console.error('Error saving emotion:', error);
    }
  };

  // Check if this is a page refresh (not a route navigation)
  const isPageRefresh = () => {
    try {
      // Method 1: Check PerformanceNavigationTiming API (modern browsers)
      const navEntries = performance.getEntriesByType('navigation');
      if (navEntries.length > 0 && navEntries[0].type === 'reload') {
        return true;
      }
      
      // Method 2: Check legacy performance.navigation API
      if (performance.navigation && performance.navigation.type === 1) { // TYPE_RELOAD = 1
        return true;
      }
      
      // Method 3: Check sessionStorage timestamp (set by beforeunload)
      const refreshTimestamp = sessionStorage.getItem('pageRefreshTimestamp');
      if (refreshTimestamp) {
        const timeDiff = Date.now() - parseInt(refreshTimestamp, 10);
        // If timestamp is very recent (within 500ms), it's likely a page refresh
        if (timeDiff < 500) {
          sessionStorage.removeItem('pageRefreshTimestamp');
          return true;
        }
        sessionStorage.removeItem('pageRefreshTimestamp');
      }
      
      return false;
    } catch (error) {
      console.error('Error checking page refresh:', error);
      return false;
    }
  };

  // Initialize emotion state
  // If page refresh, start empty; if route navigation, load from localStorage
  const [emotion, setEmotion] = useState(() => {
    if (isPageRefresh()) {
      // Page refresh: clear state
      localStorage.removeItem('homeEmotion');
      localStorage.removeItem('dialogueState');
      return '';
    } else {
      // Route navigation: load persisted state
      return loadPersistedEmotion();
    }
  });
  
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [debugInfo, setDebugInfo] = useState([]);
  const [showDebug, setShowDebug] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [micPermissionStatus, setMicPermissionStatus] = useState('unknown');
  const [networkStatus, setNetworkStatus] = useState(navigator.onLine ? 'online' : 'offline');

  // Set timestamp before page unload to detect page refresh
  useEffect(() => {
    const handleBeforeUnload = () => {
      sessionStorage.setItem('pageRefreshTimestamp', Date.now().toString());
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // Clear refresh timestamp when navigating via route (not page refresh)
  useEffect(() => {
    // Clear timestamp on route navigation to prevent false positives
    const timer = setTimeout(() => {
      sessionStorage.removeItem('pageRefreshTimestamp');
    }, 100);
    
    return () => clearTimeout(timer);
  }, [location.pathname]);

  // Save emotion whenever it changes (for navigation between pages)
  useEffect(() => {
    saveEmotion(emotion);
  }, [emotion]);

  const recognitionRef = useRef(null);
  const isStartingRef = useRef(false); // Prevent multiple simultaneous starts
  const lastNetworkCheckRef = useRef(0); // Throttle network checks
  const retryCountRef = useRef(0); // Track retry attempts

  // Detect browser
  const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
  const isEdge = /Edg/.test(navigator.userAgent);

  const emotions = ['happy', 'sad', 'angry', 'surprised', 'calm', 'anxious'];

  // Check network connectivity (with throttling to avoid spam)
  const checkNetworkConnection = async (silent = false, skipFetch = false) => {
    const now = Date.now();
    // Throttle network checks - only check once per 5 seconds unless forced
    if (!silent && now - lastNetworkCheckRef.current < 5000) {
      return navigator.onLine;
    }
    lastNetworkCheckRef.current = now;

    // Check if browser reports online status
    if (!navigator.onLine) {
      setNetworkStatus('offline');
      if (!silent) {
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'NETWORK_CHECK', 
          message: '❌ Browser reports offline status' 
        }]);
      }
      return false;
    }

    // If skipFetch is true or silent mode, just trust navigator.onLine
    // This avoids unnecessary fetch requests that might timeout
    if (skipFetch || silent) {
      setNetworkStatus('online');
      return true;
    }

    // Try to verify actual connectivity with a shorter timeout
    // Use AbortController for better timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000); // Reduced to 2 seconds

    try {
      // Try a lightweight endpoint that's more likely to respond quickly
      await fetch('https://www.google.com/generate_204', { 
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      setNetworkStatus('online');
      if (!silent) {
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'NETWORK_CHECK', 
          message: '✅ Network connection verified' 
        }]);
      }
      return true;
    } catch (error) {
      clearTimeout(timeoutId);
      // If fetch fails or times out, trust navigator.onLine
      // Don't block speech recognition if browser says we're online
      const isOnline = navigator.onLine;
      setNetworkStatus(isOnline ? 'online' : 'offline');
      
      // Only log errors if not silent and it's a real error (not just timeout)
      if (!silent && !isOnline) {
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'NETWORK_CHECK', 
          message: '❌ Network connection unavailable' 
        }]);
      }
      
      // Always return true if navigator.onLine is true, even if fetch fails
      // This allows speech recognition to proceed if browser thinks we're online
      return isOnline;
    }
  };

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => {
      setNetworkStatus('online');
      setDebugInfo(prev => [...prev, { 
        time: new Date().toLocaleTimeString(), 
        event: 'NETWORK', 
        message: '✅ Network connection restored' 
      }]);
      if (errorMessage.includes('Network error')) {
        setErrorMessage('');
      }
      // Verify connection silently (skip fetch to avoid timeouts)
      checkNetworkConnection(true, true);
    };

    const handleOffline = () => {
      setNetworkStatus('offline');
      setDebugInfo(prev => [...prev, { 
        time: new Date().toLocaleTimeString(), 
        event: 'NETWORK', 
        message: '❌ Network connection lost' 
      }]);
      if (isListening) {
        setErrorMessage('Network connection lost. Speech recognition requires internet connection.');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check (silent to avoid spam)
    checkNetworkConnection(true);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [errorMessage, isListening]);

  // Check microphone permission
  const checkMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermissionStatus('granted');
      stream.getTracks().forEach(track => track.stop()); // Stop the stream immediately
      return true;
    } catch (error) {
      setMicPermissionStatus('denied');
      const errorName = error.name;
      const errorMsg = error.message;
      console.error('Microphone permission error:', errorName, errorMsg);
      
      let userFriendlyMsg = '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        userFriendlyMsg = 'Microphone permission denied. Please allow microphone access in your browser settings.';
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        userFriendlyMsg = 'No microphone found. Please connect a microphone and try again.';
      } else if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
        userFriendlyMsg = 'Microphone is being used by another application. Please close other apps using the microphone.';
      } else {
        userFriendlyMsg = `Microphone error: ${errorName}. ${errorMsg}`;
      }
      
      setErrorMessage(userFriendlyMsg);
      setDebugInfo(prev => [...prev, { 
        time: new Date().toLocaleTimeString(), 
        event: 'PERMISSION_ERROR', 
        message: `❌ ${userFriendlyMsg} (${errorName})` 
      }]);
      return false;
    }
  };

  useEffect(() => {
    // Initialize Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported in this browser');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true; // Enable interim results for real-time feedback
    recognition.lang = 'en-US';
    
    // Chrome-specific settings
    if (isChrome) {
      // Chrome sometimes needs explicit service configuration
      // Try to set maxAlternatives if available
      if ('maxAlternatives' in recognition) {
        recognition.maxAlternatives = 1;
      }
    }

    recognition.onstart = () => {
      setIsListening(true);
      isStartingRef.current = false; // Reset flag when actually started
      retryCountRef.current = 0; // Reset retry count on successful start
      setTranscript('');
      setInterimTranscript('');
      const logMsg = `🎤 Microphone started - Listening... ${isChrome ? '(Chrome)' : isEdge ? '(Edge)' : ''}`;
      console.log(logMsg);
      setDebugInfo(prev => [...prev, { time: new Date().toLocaleTimeString(), event: 'START', message: logMsg }]);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let final = '';

      // Process all results
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }

      // Update interim transcript for real-time feedback
      if (interim) {
        setInterimTranscript(interim);
        console.log('📝 Interim transcript (user said):', interim);
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'INTERIM', 
          message: `🎤 User said (interim): "${interim}"` 
        }]);
      }

      // Process final transcript
      if (final) {
        const originalTranscript = final.trim();
        const transcriptText = originalTranscript.toLowerCase().trim();
        setTranscript(transcriptText);
        setInterimTranscript('');
        
        // Get confidence score if available
        const confidence = event.results[event.resultIndex]?.[0]?.confidence;
        const confidenceText = confidence ? ` (confidence: ${(confidence * 100).toFixed(1)}%)` : '';
        
        // Log what user said
        console.log('🎤 USER SAID (original):', originalTranscript);
        console.log('📝 USER SAID (processed):', transcriptText);
        if (confidence) {
          console.log('📊 Confidence:', (confidence * 100).toFixed(1) + '%');
        }
        console.log('📊 Full event results:', event.results);
        
        // Add to debug log with clear indication of what user said
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'RESULT', 
          message: `🎤 USER SAID: "${originalTranscript}"${confidenceText}` 
        }]);
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'PROCESSED', 
          message: `📝 Processed text: "${transcriptText}"` 
        }]);
        
        // Match spoken word with emotion
        const matchedEmotion = emotions.find(em => 
          transcriptText.includes(em) || 
          transcriptText.includes(em + 'y') ||
          transcriptText.includes(em + 'ness')
        );
        
        if (matchedEmotion) {
          console.log(`🎯 Matched emotion: ${matchedEmotion} from "${transcriptText}"`);
          setEmotion(matchedEmotion);
          setDebugInfo(prev => [...prev, { 
            time: new Date().toLocaleTimeString(), 
            event: 'MATCH', 
            message: `✅ Matched emotion: "${matchedEmotion}" from "${transcriptText}"` 
          }]);
        } else {
          console.log(`❌ No emotion matched from "${transcriptText}"`);
          setDebugInfo(prev => [...prev, { 
            time: new Date().toLocaleTimeString(), 
            event: 'NO_MATCH', 
            message: `❌ No emotion matched from "${transcriptText}"` 
          }]);
        }
      }
    };

    recognition.onerror = (event) => {
      const errorType = event.error;
      let errorMsg = `❌ Speech recognition error: ${errorType}`;
      let userFriendlyMsg = '';
      let solution = '';

      // Always reset starting flag on error
      isStartingRef.current = false;

      // Provide detailed error messages and solutions
      switch (errorType) {
        case 'audio-capture':
          userFriendlyMsg = 'Audio capture error: Cannot access microphone';
          solution = '• Check if microphone permission is granted\n• Ensure no other app is using the microphone\n• Try refreshing the page and allowing permission again';
          break;
        case 'not-allowed':
          userFriendlyMsg = 'Permission denied: Microphone access not allowed';
          solution = '• Click the lock icon in your browser address bar\n• Allow microphone access\n• Refresh the page';
          break;
        case 'no-speech':
          userFriendlyMsg = 'No speech detected';
          solution = '• Speak louder or closer to the microphone\n• Check if your microphone is working';
          break;
        case 'aborted':
          userFriendlyMsg = 'Speech recognition aborted';
          solution = '• Try clicking the microphone button again';
          break;
        case 'network':
          if (isChrome) {
            userFriendlyMsg = 'Network error: Cannot connect to speech recognition service (Chrome)';
            solution = 'Chrome-specific fixes:\n• Disable Chrome extensions (especially ad blockers, privacy extensions)\n• Go to chrome://settings/content/microphone and ensure microphone is allowed\n• Check chrome://settings/privacy - ensure "Use a web service to help resolve navigation errors" is enabled\n• Try Chrome in Incognito mode (Ctrl+Shift+N)\n• Clear Chrome cache and cookies\n• Check if Chrome extensions are blocking Google services\n• Try disabling hardware acceleration: chrome://settings/system\n• Ensure you\'re not using a VPN that blocks Google services';
          } else {
            userFriendlyMsg = 'Network error: Cannot connect to speech recognition service';
            solution = '• Check your internet connection\n• Speech recognition requires an active internet connection\n• Check if firewall/proxy is blocking the connection\n• Try refreshing the page\n• Try using a different network (mobile hotspot)';
          }
          // Automatically check network status (silent, skip fetch to avoid more timeouts)
          checkNetworkConnection(true, true);
          // Reset starting flag on network error
          isStartingRef.current = false;
          
          // Chrome-specific: Try retry with delay
          if (isChrome && retryCountRef.current < 2) {
            retryCountRef.current++;
            setDebugInfo(prev => [...prev, { 
              time: new Date().toLocaleTimeString(), 
              event: 'RETRY', 
              message: `🔄 Chrome: Retrying in 2 seconds (attempt ${retryCountRef.current})...` 
            }]);
            setTimeout(() => {
              if (!isListening && !isStartingRef.current) {
                startListening();
              }
            }, 2000);
          } else {
            retryCountRef.current = 0; // Reset after max retries
          }
          break;
        case 'service-not-allowed':
          userFriendlyMsg = 'Service not allowed';
          solution = '• Speech recognition service is not available\n• Try using a different browser (Chrome, Edge, or Safari)';
          break;
        default:
          userFriendlyMsg = `Speech recognition error: ${errorType}`;
          solution = '• Try refreshing the page\n• Check browser console for more details';
      }

      errorMsg = `${errorMsg}\n${userFriendlyMsg}\n${solution}`;
      
      console.error('❌ Speech Recognition Error:', {
        error: errorType,
        message: userFriendlyMsg,
        solution: solution,
        fullEvent: event
      });
      
      setIsListening(false);
      setErrorMessage(userFriendlyMsg);
      
      setDebugInfo(prev => [...prev, { 
        time: new Date().toLocaleTimeString(), 
        event: 'ERROR', 
        message: `❌ ${userFriendlyMsg} (${errorType})` 
      }]);
      setDebugInfo(prev => [...prev, { 
        time: new Date().toLocaleTimeString(), 
        event: 'ERROR_DETAILS', 
        message: `💡 Solution: ${solution.replace(/\n/g, ' | ')}` 
      }]);
    };

    recognition.onend = () => {
      const logMsg = '⏹️ Microphone stopped';
      console.log(logMsg);
      setIsListening(false);
      isStartingRef.current = false; // Reset flag when stopped
      setInterimTranscript('');
      setDebugInfo(prev => [...prev, { 
        time: new Date().toLocaleTimeString(), 
        event: 'END', 
        message: logMsg 
      }]);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const handleEmotionChange = (e) => {
    setEmotion(e.target.value);
  };

  const startListening = async () => {
    // Prevent multiple simultaneous starts
    if (isStartingRef.current) {
      console.warn('Already starting, ignoring duplicate start request');
      return;
    }

    if (isListening) {
      console.warn('Already listening, stopping first...');
      stopListening();
      // Wait a bit before starting again
      setTimeout(() => {
        if (!isStartingRef.current && !isListening) {
          startListening();
        }
      }, 300);
      return;
    }

    if (!recognitionRef.current) {
      setErrorMessage('Speech recognition not initialized');
      return;
    }

    // Set flag to prevent duplicate starts
    isStartingRef.current = true;
    
    try {
      // Clear previous error messages
      setErrorMessage('');
      
      // Check network connection first (speech recognition requires internet)
      // Use skipFetch=true to avoid timeout issues - trust navigator.onLine
      const isOnline = await checkNetworkConnection(false, true); // Skip fetch to avoid timeouts
      if (!isOnline) {
        const networkError = 'No internet connection. Speech recognition requires an active internet connection. Please check your network and try again.';
        setErrorMessage(networkError);
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'NETWORK_ERROR', 
          message: `❌ ${networkError}` 
        }]);
        isStartingRef.current = false;
        return;
      }
      
      // Check microphone permission
      const hasPermission = await checkMicrophonePermission();
      
      if (!hasPermission) {
        console.error('Cannot start listening: Microphone permission not granted');
        isStartingRef.current = false;
        return;
      }

      // Final check that recognition isn't already running
      if (isListening) {
        console.warn('Recognition already started, aborting');
        isStartingRef.current = false;
        return;
      }

      try {
        // Chrome-specific: Add a small delay before starting to ensure everything is ready
        if (isChrome) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        recognitionRef.current.start();
        setDebugInfo(prev => [...prev, { 
          time: new Date().toLocaleTimeString(), 
          event: 'INFO', 
          message: `✅ Network and microphone verified, starting recognition... ${isChrome ? '(Chrome)' : ''}` 
        }]);
      } catch (error) {
        console.error('Error starting recognition:', error);
        isStartingRef.current = false;
        
        // Handle specific error: already started
        if (error.message && error.message.includes('already started')) {
          setDebugInfo(prev => [...prev, { 
            time: new Date().toLocaleTimeString(), 
            event: 'WARNING', 
            message: '⚠️ Recognition already running' 
          }]);
          // Don't try to restart automatically, just reset the flag
          setIsListening(true); // Set state to match reality
        } else {
          setErrorMessage(`Failed to start recognition: ${error.message || 'Unknown error'}`);
          setDebugInfo(prev => [...prev, { 
            time: new Date().toLocaleTimeString(), 
            event: 'ERROR', 
            message: `❌ Failed to start: ${error.message || 'Unknown error'}` 
          }]);
        }
      }
    } catch (error) {
      console.error('Unexpected error in startListening:', error);
      isStartingRef.current = false;
      setErrorMessage(`Unexpected error: ${error.message || 'Unknown error'}`);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  };

  const currentLang = getLanguage();

  return (
    <div
      style={{
        minHeight: '100vh',
        minWidth: '100vw',
        // Bright rainbow gradient background - 色彩明亮的彩虹色
        background: 'linear-gradient(135deg, #ff006e 0%, #ff6b35 15%, #ffbe0b 30%, #06ffa5 45%, #00d4ff 60%, #8338ec 75%, #ff006e 100%)',
        backgroundSize: '400% 400%',
        animation: 'rainbowShift 15s ease infinite',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.6s',
        padding: '20px',
        position: 'relative',
      }}
    >
      {/* Top-left corner: Home/Admin Navigation */}
      <div
        style={{
          position: 'fixed',
          top: '20px',
          left: '20px',
          zIndex: 1000,
          display: 'flex',
          gap: '10px',
        }}
      >
        <Link
          to="/"
          style={{
            textDecoration: 'none',
            padding: '10px 20px',
            backgroundColor: location.pathname === '/' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.7)',
            color: location.pathname === '/' ? '#667eea' : '#333',
            fontWeight: location.pathname === '/' ? 'bold' : 'normal',
            borderRadius: '25px',
            boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.3s ease',
            fontSize: '14px',
            border: '2px solid rgba(255, 255, 255, 0.5)',
          }}
        >
          {t('home')}
        </Link>
        <Link
          to="/admin"
          style={{
            textDecoration: 'none',
            padding: '10px 20px',
            backgroundColor: location.pathname === '/admin' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.7)',
            color: location.pathname === '/admin' ? '#667eea' : '#333',
            fontWeight: location.pathname === '/admin' ? 'bold' : 'normal',
            borderRadius: '25px',
            boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.3s ease',
            fontSize: '14px',
            border: '2px solid rgba(255, 255, 255, 0.5)',
          }}
        >
          {t('admin')}
        </Link>
      </div>

      {/* Top-right corner: Language Switcher */}
      <button
        onClick={() => {
          const newLang = currentLang === 'en' ? 'zh' : 'en';
          setLanguage(newLang);
          window.location.reload(); // Reload to update all text
        }}
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 1000,
          padding: '10px 20px',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          color: '#667eea',
          border: '2px solid rgba(255, 255, 255, 0.5)',
          borderRadius: '25px',
          cursor: 'pointer',
          fontWeight: '600',
          fontSize: '14px',
          boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
          transition: 'all 0.3s ease',
        }}
        onMouseEnter={(e) => {
          e.target.style.backgroundColor = 'rgba(255, 255, 255, 1)';
          e.target.style.transform = 'scale(1.05)';
        }}
        onMouseLeave={(e) => {
          e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
          e.target.style.transform = 'scale(1)';
        }}
      >
        {currentLang === 'en' ? t('chinese') : t('english')}
      </button>
      <h2 style={{ 
        marginBottom: '30px', 
        color: '#ffffff', 
        fontSize: '32px', 
        fontWeight: '700', 
        textShadow: '0 4px 10px rgba(0,0,0,0.7), 0 2px 5px rgba(0,0,0,0.5), 0 1px 3px rgba(0,0,0,0.3)',
        letterSpacing: '0.5px'
      }}>{t('selectEmotion')}</h2>
      
      {/* Chrome-specific info banner - Hidden */}
      {false && isChrome && !errorMessage && (
        <div style={{
          marginBottom: '20px',
          padding: '12px 22px',
          fontSize: '13px',
          backgroundColor: 'rgba(255, 193, 7, 0.35)',
          borderRadius: '8px',
          border: '2px solid rgba(255, 193, 7, 0.6)',
          color: '#ffffff',
          textAlign: 'center',
          maxWidth: '500px',
          fontWeight: '600',
          textShadow: '0 2px 4px rgba(0,0,0,0.3)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
        }}>
          ℹ️ Using Chrome: If voice input fails, try Incognito mode or disable extensions
        </div>
      )}
      
      {/* Network Status Indicator - Hidden */}
      {false && networkStatus === 'offline' && (
        <div style={{
          marginBottom: '20px',
          padding: '12px 22px',
          fontSize: '15px',
          backgroundColor: 'rgba(255, 165, 0, 0.4)',
          borderRadius: '8px',
          border: '2px solid rgba(255, 165, 0, 0.7)',
          color: '#ffffff',
          textAlign: 'center',
          maxWidth: '500px',
          fontWeight: '600',
          textShadow: '0 2px 4px rgba(0,0,0,0.3)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
        }}>
          ⚠️ No Internet Connection - Voice input requires internet
        </div>
      )}
      
      {/* Voice Input Button - Hidden */}
      {false && (
        <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={isListening ? stopListening : startListening}
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              border: 'none',
              backgroundColor: isListening ? '#ff6b6b' : 'rgba(255, 255, 255, 0.9)',
              color: isListening ? '#fff' : '#5a4a7a',
              fontSize: '24px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
              transition: 'all 0.3s ease',
              animation: isListening ? 'pulse 1.5s infinite' : 'none'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'scale(1.1)';
              e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
            }}
          >
            {isListening ? '⏹' : '🎤'}
          </button>
          <div style={{ 
            fontSize: '15px', 
            color: '#ffffff', 
            textAlign: 'center',
            minHeight: '20px',
            fontWeight: '600',
            textShadow: '0 2px 5px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)'
          }}>
            {isListening ? 'Listening... Say an emotion' : 'Click to speak'}
            {interimTranscript && (
              <div style={{ 
                marginTop: '6px', 
                fontSize: '13px', 
                color: '#ffffff',
                fontStyle: 'italic',
                fontWeight: '500',
                textShadow: '0 2px 4px rgba(0,0,0,0.4)',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                padding: '6px 12px',
                borderRadius: '6px',
                display: 'inline-block'
              }}>
                Listening: "{interimTranscript}"
              </div>
            )}
            {transcript && !isListening && (
              <div style={{ 
                marginTop: '6px', 
                fontSize: '13px', 
                color: '#ffffff',
                fontWeight: '500',
                textShadow: '0 2px 4px rgba(0,0,0,0.4)',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                padding: '6px 12px',
                borderRadius: '6px',
                display: 'inline-block'
              }}>
                Heard: "{transcript}"
              </div>
            )}
            {errorMessage && (
              <div style={{ 
                marginTop: '10px', 
                padding: '12px', 
                fontSize: '13px', 
                backgroundColor: 'rgba(255, 0, 0, 0.35)',
                borderRadius: '8px',
                border: '2px solid rgba(255, 0, 0, 0.6)',
                color: '#ffffff',
                maxWidth: '400px',
                margin: '10px auto 0',
                fontWeight: '600',
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                boxShadow: '0 4px 12px rgba(255, 0, 0, 0.2)'
              }}>
                <div style={{ fontWeight: '700', marginBottom: '6px', fontSize: '14px' }}>⚠️ Error:</div>
                <div style={{ fontWeight: '500' }}>{errorMessage}</div>
                {errorMessage.includes('Network') && (
                  <div style={{ marginTop: '8px', fontSize: '11px', opacity: 0.9 }}>
                    <strong>{isChrome ? 'Chrome-Specific Fixes:' : 'Quick Fix:'}</strong>
                    {isChrome ? (
                      <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
                        <li>Disable Chrome extensions (especially ad blockers)</li>
                        <li>Try Chrome in Incognito mode (Ctrl+Shift+N)</li>
                        <li>Check chrome://settings/content/microphone</li>
                        <li>Enable "Use a web service" in chrome://settings/privacy</li>
                        <li>Clear Chrome cache and cookies</li>
                        <li>Disable VPN if using one</li>
                      </ul>
                    ) : (
                      <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
                        <li>Check your WiFi/Ethernet connection</li>
                        <li>Try refreshing the page</li>
                        <li>Check if firewall is blocking the connection</li>
                        <li>Try using mobile hotspot to test</li>
                      </ul>
                    )}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '5px', marginTop: '8px' }}>
                  <button
                    onClick={() => {
                      setErrorMessage('');
                      if (errorMessage.includes('Network')) {
                        checkNetworkConnection();
                      }
                    }}
                    style={{
                      padding: '4px 8px',
                      fontSize: '10px',
                      backgroundColor: 'rgba(0, 200, 0, 0.3)',
                      color: '#fff',
                      border: '1px solid rgba(0, 200, 0, 0.5)',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    {errorMessage.includes('Network') ? 'Retry Network' : 'Dismiss'}
                  </button>
                  <button
                    onClick={() => setErrorMessage('')}
                    style={{
                      padding: '4px 8px',
                      fontSize: '10px',
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      color: '#fff',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* OR Separator - Hidden with microphone voice function */}
      {false && (
        <div style={{ 
          width: '320px', 
          textAlign: 'center', 
          marginBottom: '15px', 
          color: '#ffffff',
          fontSize: '15px',
          fontWeight: '600',
          textShadow: '0 2px 4px rgba(0,0,0,0.4)',
          letterSpacing: '1px'
        }}>
          OR
        </div>
      )}

      <select 
        value={emotion} 
        onChange={handleEmotionChange} 
        style={{ 
          width: '320px', 
          padding: '14px 16px', 
          fontSize: '17px',
          fontWeight: '600',
          borderRadius: '12px',
          border: '3px solid rgba(255, 255, 255, 0.5)',
          backgroundColor: '#ffffff',
          color: '#2d1b4e',
          marginBottom: '20px',
          cursor: 'pointer',
          outline: 'none',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25), 0 2px 8px rgba(0, 0, 0, 0.15)',
          transition: 'all 0.3s ease',
          appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%232d1b4e' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 16px center',
          paddingRight: '45px'
        }}
        onMouseEnter={(e) => {
          e.target.style.borderColor = 'rgba(255, 255, 255, 0.6)';
          e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.15), 0 3px 8px rgba(0, 0, 0, 0.1)';
        }}
        onMouseLeave={(e) => {
          e.target.style.borderColor = 'rgba(255, 255, 255, 0.3)';
          e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.1), 0 2px 5px rgba(0, 0, 0, 0.05)';
        }}
        onFocus={(e) => {
          e.target.style.borderColor = 'rgba(255, 255, 255, 0.8)';
          e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.15), 0 3px 8px rgba(0, 0, 0, 0.1)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = 'rgba(255, 255, 255, 0.3)';
          e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.1), 0 2px 5px rgba(0, 0, 0, 0.05)';
        }}
      >
        <option value="">{t('chooseEmotion')}</option>
        <option value="happy">😀 Happy</option>
        <option value="sad">😢 Sad</option>
        <option value="angry">😠 Angry</option>
        <option value="surprised">😲 Surprised</option>
        <option value="calm">😌 Calm</option>
        <option value="anxious">😟 Anxious</option>
      </select>
      {emotion && (
        <>
          <div
            style={{
              marginTop: '24px',
              fontSize: '20px',
              color: '#ffffff',
              textAlign: 'center',
              padding: '18px 28px',
              backgroundColor: 'rgba(255, 255, 255, 0.25)',
              borderRadius: '12px',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.2)',
              border: '2px solid rgba(255, 255, 255, 0.4)',
              fontWeight: '600',
              textShadow: '0 2px 6px rgba(0,0,0,0.4), 0 1px 3px rgba(0,0,0,0.3)',
            }}
          >
            {t('youSelected')}{' '}
            <span style={{ 
              color: '#ffd700',
              fontWeight: '700',
              fontSize: '22px',
              textShadow: '0 2px 4px rgba(0,0,0,0.5)'
            }}>
              {emotion.charAt(0).toUpperCase() + emotion.slice(1)}
            </span>
          </div>
        </>
      )}

      {/* AI Deep Dialogue Section (reused from AIDeepDailog.jsx) */}
      <EmotionDeepDialogue emotion={emotion} spokenText={transcript} />

      {/* TongYiqianwen Detection Test - Hidden */}
      {false && (
        <div style={{ marginTop: '24px', width: '100%', maxWidth: '700px' }}>
          <TongYiqianwenDetector />
        </div>
      )}

      {/* Debug Panel - Hidden */}
      {false && (
        <div style={{ marginTop: '30px', width: '100%', maxWidth: '600px' }}>
          <button
            onClick={() => setShowDebug(!showDebug)}
            style={{
              padding: '10px 18px',
              fontSize: '13px',
              backgroundColor: 'rgba(255, 255, 255, 0.25)',
              color: '#ffffff',
              border: '2px solid rgba(255, 255, 255, 0.4)',
              borderRadius: '8px',
              cursor: 'pointer',
              marginBottom: '10px',
              fontWeight: '600',
              textShadow: '0 2px 4px rgba(0,0,0,0.3)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
            }}
          >
            {showDebug ? 'Hide' : 'Show'} Debug Info
          </button>
          
          {showDebug && (
            <div style={{
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              borderRadius: '10px',
              padding: '18px',
              maxHeight: '300px',
              overflowY: 'auto',
              fontSize: '12px',
              fontFamily: 'monospace',
              color: '#ffffff',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ 
                marginBottom: '12px', 
                fontWeight: '700', 
                fontSize: '14px',
                color: '#ffffff',
                textShadow: '0 2px 4px rgba(0,0,0,0.5)'
              }}>
                🐛 Debug Log (Check console for more details)
              </div>
              <div style={{ 
                marginBottom: '12px', 
                padding: '10px', 
                fontSize: '11px', 
                backgroundColor: 'rgba(100, 100, 255, 0.3)',
                borderRadius: '6px',
                border: '2px solid rgba(100, 100, 255, 0.5)',
                color: '#ffffff',
                fontWeight: '600'
              }}>
                <div style={{ marginBottom: '6px', color: '#ffffff', fontWeight: '600' }}>
                  <strong style={{ color: '#ffd700' }}>Browser:</strong> {isChrome ? '🌐 Chrome' : isEdge ? '🌐 Edge' : '🌐 Other'} 
                  {isChrome && (
                    <span style={{ marginLeft: '5px', fontSize: '10px', color: '#ffd700', fontWeight: '600' }}>
                      (Chrome may need extension/settings adjustments)
                    </span>
                  )}
                </div>
                <div style={{ marginBottom: '6px', color: '#ffffff', fontWeight: '600' }}>
                  <strong style={{ color: '#ffd700' }}>Network Status:</strong> {networkStatus === 'online' ? '✅ Online' : '❌ Offline'}
                </div>
                <div style={{ marginBottom: '6px', color: '#ffffff', fontWeight: '600' }}>
                  <strong style={{ color: '#ffd700' }}>Microphone Status:</strong> {micPermissionStatus === 'granted' ? '✅ Granted' : micPermissionStatus === 'denied' ? '❌ Denied' : '❓ Unknown'}
                </div>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                  <button
                    onClick={async () => {
                      setDebugInfo(prev => [...prev, { 
                        time: new Date().toLocaleTimeString(), 
                        event: 'NETWORK_CHECK', 
                        message: '🔄 Testing network connection...' 
                      }]);
                      const isOnline = await checkNetworkConnection(false, false);
                      setDebugInfo(prev => [...prev, { 
                        time: new Date().toLocaleTimeString(), 
                        event: 'NETWORK_CHECK', 
                        message: isOnline ? '✅ Network test completed - Online' : '❌ Network test completed - Offline' 
                      }]);
                    }}
                    style={{
                      padding: '6px 10px',
                      fontSize: '11px',
                      backgroundColor: 'rgba(0, 200, 0, 0.4)',
                      color: '#ffffff',
                      border: '2px solid rgba(0, 200, 0, 0.6)',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      textShadow: '0 1px 2px rgba(0,0,0,0.3)'
                    }}
                  >
                    Test Network
                  </button>
                  <button
                    onClick={checkMicrophonePermission}
                    style={{
                      padding: '6px 10px',
                      fontSize: '11px',
                      backgroundColor: 'rgba(100, 100, 255, 0.4)',
                      color: '#ffffff',
                      border: '2px solid rgba(100, 100, 255, 0.6)',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      textShadow: '0 1px 2px rgba(0,0,0,0.3)'
                    }}
                  >
                    Test Microphone
                  </button>
                </div>
              </div>
              {debugInfo.length === 0 ? (
                <div style={{ opacity: 0.6 }}>No events yet. Start listening to see microphone activity.</div>
              ) : (
                debugInfo.slice(-20).map((info, idx) => {
                  const isUserSaid = info.message.includes('USER SAID');
                  const isInterim = info.event === 'INTERIM';
                  const isProcessed = info.event === 'PROCESSED';
                  
                  return (
                    <div 
                      key={idx} 
                      style={{ 
                        marginBottom: '5px', 
                        padding: isUserSaid ? '8px' : '4px',
                        backgroundColor: info.event === 'ERROR' ? 'rgba(255, 0, 0, 0.2)' : 
                                       info.event === 'RESULT' || isUserSaid ? 'rgba(0, 255, 0, 0.3)' : 
                                       info.event === 'PROCESSED' ? 'rgba(255, 255, 0, 0.2)' :
                                       info.event === 'MATCH' ? 'rgba(0, 255, 255, 0.2)' : 
                                       isInterim ? 'rgba(255, 165, 0, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                        borderRadius: '4px',
                        border: isUserSaid ? '2px solid rgba(0, 255, 0, 0.5)' : 'none',
                        fontWeight: isUserSaid ? 'bold' : 'normal',
                        fontSize: isUserSaid ? '12px' : '11px'
                      }}
                    >
                      <span style={{ opacity: 0.7 }}>[{info.time}]</span>{' '}
                      <span style={{ 
                        color: isUserSaid ? '#90EE90' : isInterim ? '#FFA500' : '#fff',
                        textShadow: isUserSaid ? '0 0 5px rgba(0, 255, 0, 0.5)' : 'none'
                      }}>
                        {info.message}
                      </span>
                    </div>
                  );
                })
              )}
              <button
                onClick={() => setDebugInfo([])}
                style={{
                  marginTop: '10px',
                  padding: '4px 8px',
                  fontSize: '10px',
                  backgroundColor: 'rgba(255, 0, 0, 0.3)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Clear Log
              </button>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 6px 25px rgba(255, 107, 107, 0.4);
          }
        }
        @keyframes rainbowShift {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }
      `}</style>
    </div>
  );
}
