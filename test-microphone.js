/**
 * Test Code Snippet for Microphone Input
 * 
 * This file contains test functions to verify microphone input is working.
 * You can copy these functions into your browser console to test.
 */

// Test 1: Check if Speech Recognition is supported
function testSpeechRecognitionSupport() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    console.error('❌ Speech Recognition is NOT supported in this browser');
    console.log('Supported browsers: Chrome, Edge, Safari');
    return false;
  }
  
  console.log('✅ Speech Recognition is supported');
  console.log('API:', SpeechRecognition.name || 'webkitSpeechRecognition');
  return true;
}

// Test 2: Check microphone permissions
async function testMicrophonePermission() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    console.log('✅ Microphone permission granted');
    console.log('Audio tracks:', stream.getAudioTracks());
    
    // Stop the stream
    stream.getTracks().forEach(track => track.stop());
    return true;
  } catch (error) {
    console.error('❌ Microphone permission denied or error:', error);
    console.log('Error name:', error.name);
    console.log('Error message:', error.message);
    return false;
  }
}

// Test 3: Simple speech recognition test
function testSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    console.error('Speech Recognition not supported');
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  console.log('🎤 Starting speech recognition test...');
  console.log('Say something into your microphone...');

  recognition.onstart = () => {
    console.log('✅ Recognition started - microphone is active');
  };

  recognition.onresult = (event) => {
    console.log('📝 Recognition result received!');
    console.log('Event:', event);
    
    let interim = '';
    let final = '';
    
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      const confidence = event.results[i][0].confidence;
      
      console.log(`Result ${i}:`, {
        transcript,
        confidence,
        isFinal: event.results[i].isFinal
      });
      
      if (event.results[i].isFinal) {
        final += transcript;
      } else {
        interim += transcript;
      }
    }
    
    if (interim) {
      console.log('🔄 Interim transcript:', interim);
    }
    
    if (final) {
      console.log('✅ Final transcript:', final);
      console.log('🎯 Confidence:', event.results[event.resultIndex][0].confidence);
    }
  };

  recognition.onerror = (event) => {
    console.error('❌ Recognition error:', event.error);
    console.error('Error details:', event);
  };

  recognition.onend = () => {
    console.log('⏹️ Recognition ended');
  };

  recognition.start();
  
  // Auto-stop after 10 seconds
  setTimeout(() => {
    if (recognition) {
      recognition.stop();
      console.log('⏱️ Auto-stopped after 10 seconds');
    }
  }, 10000);
}

// Test 4: Monitor microphone audio levels (requires getUserMedia)
async function testMicrophoneLevels() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioContext.createAnalyser();
    const microphone = audioContext.createMediaStreamSource(stream);
    
    analyser.fftSize = 256;
    microphone.connect(analyser);
    
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    
    console.log('🎤 Monitoring microphone levels...');
    console.log('Speak into your microphone to see levels change');
    
    const checkLevels = () => {
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      const max = Math.max(...dataArray);
      
      if (max > 0) {
        console.log(`📊 Audio level - Average: ${average.toFixed(2)}, Max: ${max}`);
      }
      
      if (max > 0) {
        setTimeout(checkLevels, 100);
      }
    };
    
    checkLevels();
    
    // Stop after 5 seconds
    setTimeout(() => {
      stream.getTracks().forEach(track => track.stop());
      console.log('⏹️ Stopped monitoring');
    }, 5000);
    
  } catch (error) {
    console.error('❌ Error accessing microphone:', error);
  }
}

// Run all tests
function runAllTests() {
  console.log('🧪 Running all microphone tests...\n');
  
  console.log('Test 1: Speech Recognition Support');
  console.log('-----------------------------------');
  const supported = testSpeechRecognitionSupport();
  console.log('');
  
  if (supported) {
    console.log('Test 2: Microphone Permission');
    console.log('-----------------------------');
    testMicrophonePermission().then(() => {
      console.log('');
      console.log('Test 3: Speech Recognition (say something)');
      console.log('-------------------------------------------');
      testSpeechRecognition();
    });
  }
}

// Export for use in console
if (typeof window !== 'undefined') {
  window.testMicrophone = {
    testSpeechRecognitionSupport,
    testMicrophonePermission,
    testSpeechRecognition,
    testMicrophoneLevels,
    runAllTests
  };
  
  console.log('✅ Test functions loaded!');
  console.log('Available functions:');
  console.log('  - window.testMicrophone.testSpeechRecognitionSupport()');
  console.log('  - window.testMicrophone.testMicrophonePermission()');
  console.log('  - window.testMicrophone.testSpeechRecognition()');
  console.log('  - window.testMicrophone.testMicrophoneLevels()');
  console.log('  - window.testMicrophone.runAllTests()');
  console.log('\nRun: window.testMicrophone.runAllTests() to test everything');
}
