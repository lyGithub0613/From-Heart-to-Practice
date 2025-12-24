import React, { useState, useEffect, useRef, useMemo } from 'react';

// Test function to detect if TongYiqianwen (通义千问) MLL is being used
// This function checks multiple evidence points to determine TongYiqianwen usage
export async function testTongYiqianwenUsage(apiBaseUrl = null) {
  const API_BASE_URL = apiBaseUrl || import.meta.env.VITE_API_URL || 'http://localhost:3001';
  const evidence = {
    isUsingTongYiqianwen: false,
    evidence: [],
    details: {},
    errors: [],
  };

  try {
    // Evidence 1: Check backend API configuration endpoint (if exists)
    // We'll try to get provider info from the health endpoint or create a test endpoint
    try {
      const healthResponse = await fetch(`${API_BASE_URL}/health`);
      if (healthResponse.ok) {
        evidence.evidence.push('✅ Backend server is reachable');
      }
    } catch (error) {
      evidence.errors.push(`Backend health check failed: ${error.message}`);
    }

    // Evidence 2: Make a test API call to deep-dialogue endpoint
    // This will reveal the provider through error messages or response headers
    try {
      const testResponse = await fetch(`${API_BASE_URL}/api/deep-dialogue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emotion: 'test',
          spokenText: '',
          dialogueHistory: [],
          step: 1,
        }),
      });

      const testData = await testResponse.json();

      // Check error messages for TongYiqianwen indicators
      if (testData.error) {
        const errorMsg = testData.error.toLowerCase();
        
        // Check for TongYiqianwen-specific error messages
        if (errorMsg.includes('qwen') || 
            errorMsg.includes('千问') || 
            errorMsg.includes('通义') ||
            errorMsg.includes('dashscope') ||
            errorMsg.includes('aliyun')) {
          evidence.isUsingTongYiqianwen = true;
          evidence.evidence.push(`✅ Error message indicates TongYiqianwen: "${testData.error}"`);
          evidence.details.errorMessage = testData.error;
        } else if (errorMsg.includes('api key') || errorMsg.includes('api not configured')) {
          // If API key is missing, we can't determine provider
          evidence.evidence.push('⚠️ API key not configured - cannot determine provider');
        }
      } else if (testResponse.ok && testData.question) {
        // If the API call succeeds, we can infer it's working
        // But we need to check response headers or make another check
        evidence.evidence.push('✅ API call succeeded - checking for TongYiqianwen indicators...');
      }
    } catch (error) {
      // Network error - backend might not be running
      evidence.errors.push(`API test call failed: ${error.message}`);
    }

    // Evidence 3: Check response headers for Dashscope/TongYiqianwen indicators
    // Note: This might not always be available due to CORS
    
    // Evidence 4: Try to detect from server logs or create a dedicated endpoint
    // For now, we'll check common indicators in error messages
    
    // Additional evidence: Check if the baseURL pattern matches Dashscope
    // We can't directly access env vars from frontend, but we can infer from behavior
    
    return evidence;
  } catch (error) {
    evidence.errors.push(`Test function error: ${error.message}`);
    return evidence;
  }
}

// Enhanced version that also checks backend endpoint for provider info
export async function detectTongYiqianwenProvider(apiBaseUrl = null) {
  const API_BASE_URL = apiBaseUrl || import.meta.env.VITE_API_URL || 'http://localhost:3001';
  const result = {
    provider: 'unknown',
    isTongYiqianwen: false,
    evidence: [],
    confidence: 'low',
    details: {},
  };

  try {
    // Method 1: Check dedicated provider info endpoint (most reliable)
    try {
      const providerResponse = await fetch(`${API_BASE_URL}/api/provider-info`);
      if (providerResponse.ok) {
        const providerData = await providerResponse.json();
        
        if (providerData.configured && providerData.provider === 'qwen') {
          result.provider = 'tongyiqianwen';
          result.isTongYiqianwen = true;
          result.confidence = 'high';
          result.evidence.push(`✅ Provider info endpoint confirms: ${providerData.name || 'TongYiqianwen'}`);
          result.evidence.push(`   Service: ${providerData.service || 'Dashscope'}`);
          result.evidence.push(`   Model: ${providerData.model || 'qwen-turbo'}`);
          result.evidence.push(`   Base URL: ${providerData.baseURL}`);
          result.details = providerData;
          return result; // Early return since we have definitive info
        } else if (providerData.configured) {
          result.provider = providerData.provider;
          result.evidence.push(`ℹ️ Provider info endpoint indicates: ${providerData.name || providerData.provider}`);
          result.details = providerData;
        } else {
          result.evidence.push(`⚠️ Provider info endpoint: ${providerData.message || 'No API key configured'}`);
          result.confidence = 'none';
        }
      }
    } catch (error) {
      result.evidence.push(`⚠️ Provider info endpoint not available: ${error.message}`);
    }

    // Method 2: Try to get provider info from a test API call (fallback if provider-info endpoint unavailable)
    // Only do this if we don't already have high confidence from Method 1
    if (result.confidence !== 'high') {
      try {
        const testResponse = await fetch(`${API_BASE_URL}/api/deep-dialogue`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            emotion: 'happy',
            spokenText: 'test detection',
            dialogueHistory: [],
            step: 1,
          }),
        });

        const responseData = await testResponse.json();

        // Analyze error messages for provider indicators
        if (responseData.error) {
          const errorLower = responseData.error.toLowerCase();
          
          // TongYiqianwen indicators
          if (errorLower.includes('qwen') || 
              errorLower.includes('千问') || 
              errorLower.includes('通义') ||
              errorLower.includes('dashscope') ||
              errorLower.includes('aliyun') ||
              errorLower.includes('阿里')) {
            result.provider = 'tongyiqianwen';
            result.isTongYiqianwen = true;
            result.confidence = result.confidence === 'none' ? 'medium' : 'high';
            result.evidence.push(`Error message contains TongYiqianwen indicators: "${responseData.error}"`);
            result.details.errorMessage = responseData.error;
          }
          // Deepseek indicators
          else if (errorLower.includes('deepseek')) {
            result.provider = 'deepseek';
            result.confidence = 'medium';
            result.evidence.push(`Error message indicates Deepseek: "${responseData.error}"`);
          }
          // OpenAI indicators
          else if (errorLower.includes('openai') || errorLower.includes('gpt')) {
            result.provider = 'openai';
            result.confidence = 'medium';
            result.evidence.push(`Error message indicates OpenAI: "${responseData.error}"`);
          }
          // Generic API key error
          else if (errorLower.includes('api key') || errorLower.includes('api not configured')) {
            result.evidence.push('⚠️ API key not configured - cannot determine provider');
            result.confidence = 'none';
          }
        } else if (testResponse.ok) {
          // API call succeeded - check response characteristics
          result.evidence.push('✅ API call succeeded');
          
          // If we get a successful response, we can't definitively determine provider
          // But we can note that some AI provider is working
          result.evidence.push('ℹ️ Successful API response - provider is active but type cannot be determined from response alone');
          if (result.confidence === 'none') {
            result.confidence = 'low';
          }
        }

        // Method 3: Check response headers (if available)
        const responseHeaders = {};
        testResponse.headers.forEach((value, key) => {
          responseHeaders[key] = value;
        });
        
        // Look for Dashscope/TongYiqianwen headers
        for (const [key, value] of Object.entries(responseHeaders)) {
          const headerLower = key.toLowerCase() + ' ' + value.toLowerCase();
          if (headerLower.includes('dashscope') || 
              headerLower.includes('aliyun') ||
              headerLower.includes('qwen')) {
            result.provider = 'tongyiqianwen';
            result.isTongYiqianwen = true;
            result.confidence = 'high';
            result.evidence.push(`Response header indicates TongYiqianwen: ${key}: ${value}`);
          }
        }
      } catch (error) {
        result.evidence.push(`⚠️ Test API call failed: ${error.message}`);
      }
    }

    return result;
  } catch (error) {
    result.evidence.push(`❌ Detection failed: ${error.message}`);
    return result;
  }
}

// Reusable AI Deep Dialogue card driven by an emotion + optional spoken text.
// This is intended to be embedded inside other pages (e.g. Home).
export function EmotionDeepDialogue({ emotion, spokenText }) {
  // Load persisted state from localStorage
  const loadPersistedState = () => {
    try {
      const saved = localStorage.getItem('dialogueState');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Only restore if emotion matches (to avoid showing wrong dialogue)
        if (parsed.emotion === emotion) {
          return parsed;
        }
      }
    } catch (error) {
      console.error('Error loading persisted state:', error);
    }
    return null;
  };

  // Save state to localStorage
  const savePersistedState = (state) => {
    try {
      localStorage.setItem('dialogueState', JSON.stringify({
        ...state,
        emotion, // Always include current emotion
        timestamp: Date.now(),
      }));
    } catch (error) {
      console.error('Error saving persisted state:', error);
    }
  };

  // Load persisted state - this will be recalculated when emotion changes
  const persistedState = useMemo(() => loadPersistedState(), [emotion]);
  const hasPersistedState = persistedState && persistedState.emotion === emotion;
  
  const [isDeepDialogueActive, setIsDeepDialogueActive] = useState(() => {
    if (hasPersistedState) {
      return persistedState.isDeepDialogueActive || persistedState.showDialogueSummary || false;
    }
    return false;
  });
  const [questionNumber, setQuestionNumber] = useState(() => hasPersistedState ? persistedState.questionNumber : 0);
  const [currentDialogueQuestion, setCurrentDialogueQuestion] = useState(() => hasPersistedState ? persistedState.currentDialogueQuestion : '');
  const [currentDialogueAnswer, setCurrentDialogueAnswer] = useState(() => hasPersistedState ? persistedState.currentDialogueAnswer : '');
  const [dialogueHistory, setDialogueHistory] = useState(() => hasPersistedState ? (persistedState.dialogueHistory || []) : []);
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [apiError, setApiError] = useState('');
  const [showDialogueSummary, setShowDialogueSummary] = useState(() => hasPersistedState ? persistedState.showDialogueSummary : false);
  const [completedDialogueHistory, setCompletedDialogueHistory] = useState(() => hasPersistedState ? (persistedState.completedDialogueHistory || []) : []);
  const [emotionCard, setEmotionCard] = useState(() => hasPersistedState ? persistedState.emotionCard : null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [microTasks, setMicroTasks] = useState(() => hasPersistedState ? (persistedState.microTasks || []) : []);
  const [isGeneratingTasks, setIsGeneratingTasks] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState(() => hasPersistedState ? persistedState.currentSessionId : null);

  // API endpoint - adjust if your backend runs on different port
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  // Save state to localStorage whenever it changes
  useEffect(() => {
    savePersistedState({
      isDeepDialogueActive,
      questionNumber,
      currentDialogueQuestion,
      currentDialogueAnswer,
      dialogueHistory,
      showDialogueSummary,
      completedDialogueHistory,
      emotionCard,
      microTasks,
      currentSessionId,
    });
  }, [
    isDeepDialogueActive,
    questionNumber,
    currentDialogueQuestion,
    currentDialogueAnswer,
    dialogueHistory,
    showDialogueSummary,
    completedDialogueHistory,
    emotionCard,
    microTasks,
    currentSessionId,
    emotion, // Include emotion in dependencies
  ]);

  // Call AI API to generate question
  // This function supports unlimited questions - the dialogue continues until user clicks "Finish"
  // Each question is generated based on the conversation history, allowing for deep exploration
  const generateQuestionFromAI = async (step, emotion, spokenText, history) => {
    setIsLoadingQuestion(true);
    setApiError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/deep-dialogue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emotion,
          spokenText: (spokenText || '').trim(),
          dialogueHistory: history, // Pass full conversation history for context-aware questions
          step, // Step number (1, 2, 3, 4, ...) - supports unlimited questions
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.question || '';
    } catch (error) {
      console.error('Error calling AI API:', error);
      setApiError(`Failed to generate question: ${error.message}`);
      // Fallback to static question if API fails
      return getFallbackQuestion(step, emotion, spokenText, history);
    } finally {
      setIsLoadingQuestion(false);
    }
  };

  // Fallback questions if API fails
  // Supports unlimited questions - cycles through fallback questions if needed
  const getFallbackQuestion = (step, emotion, spokenTextParam = '', history = []) => {
    if (step === 1) {
      const base = `You mentioned feeling ${emotion}.`;
      const context = spokenTextParam
        ? ` In your own words, you said: "${spokenTextParam}".`
        : '';
      return (
        base +
        context +
        ' If you look at today, what specific moment or situation most strongly triggered this feeling?'
      );
    } else {
      // Generate follow-up questions based on history and step number
      // These questions can be used indefinitely by cycling through them
      const followUpQuestions = [
        `What do you feel you most need right now—from yourself or from others—to take one small helpful step?`,
        `How does this ${emotion} feeling show up in your body? What physical sensations do you notice?`,
        `If you could change one thing about this situation, what would it be?`,
        `What would you tell a friend who was feeling this way?`,
        `What strengths or resources do you have that could help you navigate this?`,
        `What patterns do you notice in how you're responding to this situation?`,
        `What would help you feel more supported or understood right now?`,
        `What's one small action you could take that would make a difference?`,
        `How do you want to feel instead, and what would need to change for that?`,
        `What have you learned about yourself from this experience?`,
      ];
      // Cycle through follow-up questions based on step number
      // This allows for unlimited questions by repeating the cycle
      const questionIndex = (step - 2) % followUpQuestions.length;
      return followUpQuestions[questionIndex];
    }
  };

  // Track if this is the initial mount and previous emotion
  const isInitialMountRef = useRef(true);
  const prevEmotionRef = useRef(emotion);

  // When emotion changes, (re)start the dialogue
  useEffect(() => {
    const emotionChanged = emotion !== prevEmotionRef.current;
    const isInitialMount = isInitialMountRef.current;
    
    // On initial mount with persisted state, don't reset
    if (isInitialMount) {
      isInitialMountRef.current = false;
      prevEmotionRef.current = emotion;
      
      // If we have persisted state for this emotion, it's already restored in useState
      if (hasPersistedState && emotion) {
        // Make sure dialogue is active if we have content
        if (hasPersistedState && (persistedState.showDialogueSummary || persistedState.dialogueHistory?.length > 0)) {
          // Already restored, just ensure active state
          return;
        }
      }
      
      // If no persisted state but emotion exists, start new dialogue
      if (emotion && !hasPersistedState) {
        setIsDeepDialogueActive(true);
        setQuestionNumber(1);
        generateQuestionFromAI(1, emotion, spokenText, []).then((question) => {
          if (question) {
            setCurrentDialogueQuestion(question);
          }
        });
      }
      return;
    }
    
    // After initial mount, only reset if emotion actually changed
    if (emotionChanged) {
      prevEmotionRef.current = emotion;
      
      if (!emotion) {
        setIsDeepDialogueActive(false);
        setQuestionNumber(0);
        setCurrentDialogueQuestion('');
        setCurrentDialogueAnswer('');
        setDialogueHistory([]);
        setApiError('');
        setShowDialogueSummary(false);
        setCompletedDialogueHistory([]);
        setEmotionCard(null);
        setMicroTasks([]);
        setCurrentSessionId(null);
        localStorage.removeItem('dialogueState');
        return;
      }

      // Emotion changed - start new dialogue
      setIsDeepDialogueActive(true);
      setQuestionNumber(1);
      setCurrentDialogueAnswer('');
      setDialogueHistory([]);
      setApiError('');
      setShowDialogueSummary(false);
      setCompletedDialogueHistory([]);
      setEmotionCard(null);
      setMicroTasks([]);
      setCurrentSessionId(null);

      generateQuestionFromAI(1, emotion, spokenText, []).then((question) => {
        if (question) {
          setCurrentDialogueQuestion(question);
        }
      });
    }
    // If emotion hasn't changed, keep existing state (already persisted)
  }, [emotion, spokenText]);

  // Show content if we have emotion OR if we have persisted content (for page navigation)
  if (!emotion && !showDialogueSummary && !hasPersistedState) return null;

  const handleSkip = () => {
    setIsDeepDialogueActive(false);
    setQuestionNumber(0);
    setCurrentDialogueQuestion('');
    setCurrentDialogueAnswer('');
  };

  const handleNext = async () => {
    if (!currentDialogueAnswer.trim()) return;

    // Save current Q&A
    const updatedHistory = [
      ...dialogueHistory,
      {
        question: currentDialogueQuestion,
        answer: currentDialogueAnswer.trim(),
      },
    ];
    setDialogueHistory(updatedHistory);

    // Generate next question from AI
    const nextQuestionNumber = questionNumber + 1;
    setQuestionNumber(nextQuestionNumber);
    setCurrentDialogueAnswer('');
    
    // Generate next question from AI
    const nextQ = await generateQuestionFromAI(nextQuestionNumber, emotion, spokenText, updatedHistory);
    if (nextQ) {
      setCurrentDialogueQuestion(nextQ);
    }
  };

  const handleFinish = async () => {
    // Save final Q&A before finishing
    let finalHistory = [...dialogueHistory];
    
    // If there's a current answer, add it to history
    if (currentDialogueAnswer.trim() && currentDialogueQuestion) {
      finalHistory = [
        ...dialogueHistory,
        {
          question: currentDialogueQuestion,
          answer: currentDialogueAnswer.trim(),
        },
      ];
    }

    // Store completed dialogue and show summary
    if (finalHistory.length > 0) {
      setCompletedDialogueHistory(finalHistory);
      setShowDialogueSummary(true);
      
      // Generate emotion card (ETB summary) from dialogue
      await generateEmotionCard(emotion, spokenText, finalHistory);
    }

    // Close active dialogue
    setIsDeepDialogueActive(false);
    setQuestionNumber(0);
    setCurrentDialogueQuestion('');
    setCurrentDialogueAnswer('');
  };

  // Generate ETB summary (Emotion-Thought-Behavior) from dialogue history
  const generateEmotionCard = async (emotionParam, spokenTextParam, history) => {
    setIsGeneratingCard(true);
    try {
      // Create a session first
      const sessionResponse = await fetch(`${API_BASE_URL}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emotion: emotionParam, spokenText: spokenTextParam }),
      });
      
      if (!sessionResponse.ok) {
        throw new Error('Failed to create session');
      }
      
      const sessionData = await sessionResponse.json();
      const sessionId = sessionData.id;
      setCurrentSessionId(sessionId);

      // Save all Q&A pairs to the session
      for (let i = 0; i < history.length; i++) {
        await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/qa`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionNumber: i + 1,
            question: history[i].question,
            answer: history[i].answer,
          }),
        });
      }

      // Generate ETB summary from dialogue
      const etbSummary = await generateETBFromDialogue(emotionParam, history);
      
      // Save ETB summary
      const etbResponse = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/etb`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emotion: emotionParam,
          thought: etbSummary.thought,
          behavior: etbSummary.behavior,
        }),
      });

      if (etbResponse.ok) {
        setEmotionCard({
          emotion: emotionParam,
          thought: etbSummary.thought,
          behavior: etbSummary.behavior,
        });
        
        // Generate micro-tasks after ETB summary is saved
        await generateMicroTasks(sessionId);
      }
    } catch (error) {
      console.error('Error generating emotion card:', error);
      // Fallback: create a simple ETB summary
      setEmotionCard({
        emotion: emotionParam,
        thought: `Based on our dialogue, you've explored your feelings about ${emotionParam}.`,
        behavior: `Consider how these insights can guide your actions and responses.`,
      });
    } finally {
      setIsGeneratingCard(false);
    }
  };

  // Generate micro-tasks based on session and historical data
  const generateMicroTasks = async (sessionId) => {
    setIsGeneratingTasks(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/tasks/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        const data = await response.json();
        // Fetch the saved tasks with their IDs from the database
        const sessionResponse = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}`);
        if (sessionResponse.ok) {
          const sessionData = await sessionResponse.json();
          setMicroTasks(sessionData.tasks || data.tasks || []);
        } else {
          setMicroTasks(data.tasks || []);
        }
      } else {
        console.error('Failed to generate micro-tasks');
      }
    } catch (error) {
      console.error('Error generating micro-tasks:', error);
    } finally {
      setIsGeneratingTasks(false);
    }
  };

  // Mark micro-task as completed
  const completeTask = async (taskId) => {
    if (!currentSessionId) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${currentSessionId}/tasks/${taskId}/complete`, {
        method: 'PUT',
      });
      
      if (response.ok) {
        // Update local state
        setMicroTasks(prevTasks =>
          prevTasks.map(task =>
            task.task_id === taskId || task.id === taskId
              ? { ...task, is_completed: true }
              : task
          )
        );
      }
    } catch (error) {
      console.error('Error completing task:', error);
    }
  };

  // Generate ETB summary from dialogue
  const generateETBFromDialogue = async (emotionParam, history) => {
    // Build dialogue context for ETB generation
    const allAnswers = history.map(item => item.answer).join(' ');
    const keyInsights = history.slice(-3).map(item => item.answer).join(' ');
    
    return {
      thought: `Through our conversation, you've explored various aspects of feeling ${emotionParam}. ${keyInsights.substring(0, 150)}...`,
      behavior: `Based on your reflections, consider how understanding these feelings can help you respond more intentionally in similar situations.`,
    };
  };

  const handleCloseSummary = () => {
    setShowDialogueSummary(false);
    setCompletedDialogueHistory([]);
    setEmotionCard(null);
  };

  // Show dialogue summary if finished (check this BEFORE the early return)
  if (showDialogueSummary && completedDialogueHistory.length > 0) {
    return (
      <div
        style={{
          marginTop: '24px',
          width: '100%',
          maxWidth: '600px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* Dialogue Summary Card */}
        <div
          style={{
            width: '100%',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            padding: '18px 20px',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
            border: '2px solid rgba(255, 255, 255, 0.4)',
          }}
        >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span style={{ fontSize: '18px', lineHeight: 1 }}>📋</span>
            <div
              style={{
                fontWeight: 700,
                fontSize: '16px',
                color: '#ffffff',
                textShadow: '0 2px 6px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.4)',
              }}
            >
              Dialogue Summary
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseSummary}
            style={{
              padding: '4px 12px',
              fontSize: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              color: '#fff',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.3)',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>

        <div
          style={{
            maxHeight: '500px',
            overflowY: 'auto',
            padding: '16px',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            borderRadius: '10px',
            border: '2px solid rgba(255, 255, 255, 0.25)',
          }}
        >
          {completedDialogueHistory.map((item, index) => (
            <div
              key={index}
              style={{
                marginBottom: '24px',
                paddingBottom: '24px',
                borderBottom: index < completedDialogueHistory.length - 1 
                  ? '1px solid rgba(255,255,255,0.2)' 
                  : 'none',
              }}
            >
              <div
                style={{
                  fontSize: '12px',
                  color: '#ffffff',
                  marginBottom: '8px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                }}
              >
                Question {index + 1}
              </div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#ffffff',
                  marginBottom: '12px',
                  fontWeight: 600,
                  lineHeight: '1.6',
                  textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                }}
              >
                <span style={{ color: '#ffd700', fontWeight: 700, marginRight: '6px', textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>Q:</span> 
                {item.question}
              </div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#ffffff',
                  lineHeight: '1.6',
                  paddingLeft: '16px',
                  borderLeft: '4px solid rgba(255, 215, 0, 0.8)',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  padding: '12px 16px',
                  borderRadius: '6px',
                  textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                }}
              >
                <span style={{ color: '#87ceeb', fontWeight: 700, marginRight: '6px', textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>A:</span> 
                {item.answer}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: '16px',
            padding: '14px',
            backgroundColor: 'rgba(255, 255, 255, 0.25)',
            borderRadius: '8px',
            fontSize: '13px',
            color: '#ffffff',
            textAlign: 'center',
            fontWeight: 700,
            border: '2px solid rgba(255, 255, 255, 0.4)',
            textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
          }}
        >
          Total Questions: <span style={{ color: '#ffd700', fontSize: '15px', fontWeight: 700, textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>{completedDialogueHistory.length}</span>
        </div>
        </div>

        {/* Emotion Card (ETB Summary) - displayed after dialogue summary */}
        {isGeneratingCard && (
          <div
            style={{
              width: '100%',
              padding: '20px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '16px',
              textAlign: 'center',
              color: '#ffffff',
              border: '2px solid rgba(255, 255, 255, 0.4)',
              textShadow: '0 2px 4px rgba(0,0,0,0.5)',
              fontWeight: 600,
            }}
          >
            Generating Emotion Card...
          </div>
        )}
        
        {emotionCard && !isGeneratingCard && (
          <div
            style={{
              width: '100%',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '16px',
              padding: '18px 20px',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
              border: '2px solid rgba(255, 255, 255, 0.4)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
              }}
            >
              <span style={{ fontSize: '18px', lineHeight: 1 }}>💭</span>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '16px',
                  color: '#ffffff',
                  textShadow: '0 2px 6px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.4)',
                }}
              >
                Emotion-Thought-Behavior Card
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                borderRadius: '10px',
                border: '2px solid rgba(255, 255, 255, 0.25)',
              }}
            >
              {/* Emotion */}
              <div style={{ marginBottom: '20px' }}>
                <div
                  style={{
                    fontSize: '12px',
                    color: '#ffffff',
                    marginBottom: '8px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                  }}
                >
                  Emotion
                </div>
                <div
                  style={{
                    fontSize: '18px',
                    color: '#ffd700',
                    fontWeight: 700,
                    textShadow: '0 2px 6px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.4)',
                  }}
                >
                  {emotionCard.emotion.charAt(0).toUpperCase() + emotionCard.emotion.slice(1)}
                </div>
              </div>

              {/* Thought */}
              <div style={{ marginBottom: '20px' }}>
                <div
                  style={{
                    fontSize: '12px',
                    color: '#ffffff',
                    marginBottom: '8px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                  }}
                >
                  Thought
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    color: '#ffffff',
                    lineHeight: '1.6',
                    padding: '12px 16px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '6px',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                    borderLeft: '4px solid rgba(255, 215, 0, 0.8)',
                  }}
                >
                  {emotionCard.thought}
                </div>
              </div>

              {/* Behavior */}
              <div>
                <div
                  style={{
                    fontSize: '12px',
                    color: '#ffffff',
                    marginBottom: '8px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                  }}
                >
                  Behavior
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    color: '#ffffff',
                    lineHeight: '1.6',
                    padding: '12px 16px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '6px',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                    borderLeft: '4px solid rgba(135, 206, 235, 0.8)',
                  }}
                >
                  {emotionCard.behavior}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Micro-Tasks Section */}
        {isGeneratingTasks && (
          <div
            style={{
              width: '100%',
              padding: '20px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '16px',
              textAlign: 'center',
              color: '#ffffff',
              border: '2px solid rgba(255, 255, 255, 0.4)',
              textShadow: '0 2px 4px rgba(0,0,0,0.5)',
              fontWeight: 600,
            }}
          >
            Generating Micro-Tasks...
          </div>
        )}

        {microTasks.length > 0 && !isGeneratingTasks && (
          <div
            style={{
              width: '100%',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '16px',
              padding: '18px 20px',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
              border: '2px solid rgba(255, 255, 255, 0.4)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
              }}
            >
              <span style={{ fontSize: '18px', lineHeight: 1 }}>✨</span>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '16px',
                  color: '#ffffff',
                  textShadow: '0 2px 6px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.4)',
                }}
              >
                Recommended Micro-Tasks
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {microTasks.map((task, index) => {
                const taskId = task.task_id || task.id || `task_${index}`;
                const isCompleted = task.is_completed || false;
                
                return (
                  <div
                    key={taskId}
                    style={{
                      padding: '14px 16px',
                      backgroundColor: isCompleted 
                        ? 'rgba(144, 238, 144, 0.2)' 
                        : 'rgba(0, 0, 0, 0.4)',
                      borderRadius: '10px',
                      border: isCompleted
                        ? '2px solid rgba(144, 238, 144, 0.5)'
                        : '2px solid rgba(255, 255, 255, 0.25)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      transition: 'all 0.3s ease',
                    }}
                  >
                    <button
                      onClick={() => !isCompleted && completeTask(taskId)}
                      disabled={isCompleted}
                      style={{
                        minWidth: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: isCompleted
                          ? '2px solid rgba(144, 238, 144, 0.8)'
                          : '2px solid rgba(255, 255, 255, 0.5)',
                        backgroundColor: isCompleted
                          ? 'rgba(144, 238, 144, 0.3)'
                          : 'transparent',
                        cursor: isCompleted ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: '2px',
                        flexShrink: 0,
                      }}
                    >
                      {isCompleted && (
                        <span style={{ color: '#90ee90', fontSize: '14px', fontWeight: 'bold' }}>✓</span>
                      )}
                    </button>
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          fontSize: '15px',
                          fontWeight: 600,
                          color: '#ffffff',
                          marginBottom: '6px',
                          textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                          textDecoration: isCompleted ? 'line-through' : 'none',
                          opacity: isCompleted ? 0.7 : 1,
                        }}
                      >
                        {task.title}
                      </div>
                      <div
                        style={{
                          fontSize: '13px',
                          color: '#ffffff',
                          lineHeight: '1.5',
                          textShadow: '0 1px 3px rgba(0,0,0,0.5)',
                          opacity: isCompleted ? 0.6 : 0.9,
                        }}
                      >
                        {task.description}
                      </div>
                      {task.category && (
                        <div
                          style={{
                            marginTop: '8px',
                            fontSize: '11px',
                            color: '#ffd700',
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                          }}
                        >
                          {task.category}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!isDeepDialogueActive || questionNumber === 0) return null;

  return (
    <div
      style={{
        marginTop: '24px',
        width: '100%',
        maxWidth: '600px',
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderRadius: '16px',
        padding: '20px 22px',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 10px 35px rgba(0, 0, 0, 0.3), 0 5px 15px rgba(0, 0, 0, 0.2)',
        border: '2px solid rgba(255, 255, 255, 0.5)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: '10px',
          gap: '8px',
        }}
      >
        <span
          style={{
            fontSize: '18px',
            lineHeight: 1,
          }}
        >
          🧠
        </span>
        <div
          style={{
            fontWeight: 700,
            fontSize: '16px',
            color: '#ffffff',
            textShadow: '0 3px 8px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
          }}
        >
          AI Deep Dialogue
        </div>
        <span
          style={{
            fontSize: '12px',
            color: '#ffffff',
            marginLeft: 'auto',
            fontWeight: '600',
            textShadow: '0 2px 4px rgba(0,0,0,0.4)',
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid rgba(255, 255, 255, 0.3)',
          }}
        >
              {`Question ${questionNumber}`}
        </span>
      </div>

      {dialogueHistory.length > 0 && (
        <div
          style={{
            marginBottom: '12px',
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            maxHeight: '110px',
            overflowY: 'auto',
            fontSize: '13px',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
          }}
        >
          {dialogueHistory.map((item, index) => (
            <div key={index} style={{ marginBottom: '10px', paddingBottom: '10px', borderBottom: index < dialogueHistory.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
              <div style={{ 
                fontWeight: 600, 
                color: '#ffffff', 
                textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                marginBottom: '4px',
                lineHeight: '1.5'
              }}>
                <span style={{ color: '#ffd700', fontWeight: 700, fontSize: '14px', marginRight: '6px' }}>Q:</span> 
                {item.question}
              </div>
              <div style={{ 
                marginTop: '6px', 
                color: '#ffffff', 
                textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                paddingLeft: '12px',
                borderLeft: '2px solid rgba(135, 206, 235, 0.5)',
                lineHeight: '1.5'
              }}>
                <span style={{ color: '#87ceeb', fontWeight: 700, fontSize: '14px', marginRight: '6px' }}>A:</span> 
                {item.answer}
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoadingQuestion && (
        <div
          style={{
            marginBottom: '10px',
            fontSize: '14px',
            color: '#ffffff',
            fontStyle: 'italic',
            textAlign: 'center',
            padding: '12px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            fontWeight: '600',
            textShadow: '0 2px 6px rgba(0,0,0,0.5), 0 1px 3px rgba(0,0,0,0.3)',
          }}
        >
          🤖 AI is thinking...
        </div>
      )}

      {apiError && (
        <div
          style={{
            marginBottom: '10px',
            padding: '10px 12px',
            fontSize: '12px',
            color: '#ffffff',
            backgroundColor: 'rgba(255, 0, 0, 0.35)',
            borderRadius: '8px',
            border: '2px solid rgba(255, 0, 0, 0.5)',
            fontWeight: '600',
            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
            boxShadow: '0 4px 12px rgba(255, 0, 0, 0.2)',
          }}
        >
          ⚠️ {apiError} (Using fallback question)
        </div>
      )}

      {currentDialogueQuestion && !isLoadingQuestion && (
        <div
          style={{
            marginBottom: '12px',
            fontSize: '15px',
            color: '#ffffff',
            textAlign: 'left',
            fontWeight: 600,
            lineHeight: '1.7',
            textShadow: '0 3px 8px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
            padding: '14px 16px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '10px',
            border: '2px solid rgba(255, 255, 255, 0.4)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
          }}
        >
          {currentDialogueQuestion}
        </div>
      )}

      <textarea
        value={currentDialogueAnswer}
        onChange={(e) => setCurrentDialogueAnswer(e.target.value)}
        placeholder={isLoadingQuestion ? "Waiting for AI question..." : "Type your reflection here..."}
        disabled={isLoadingQuestion || !currentDialogueQuestion}
        rows={3}
        style={{
          width: '100%',
          borderRadius: '10px',
          border: isLoadingQuestion || !currentDialogueQuestion 
            ? '2px solid rgba(255,255,255,0.3)' 
            : '2px solid rgba(255,255,255,0.5)',
          padding: '12px 14px',
          fontSize: '14px',
          resize: 'vertical',
          outline: 'none',
          backgroundColor: isLoadingQuestion || !currentDialogueQuestion 
            ? 'rgba(255,255,255,0.8)' 
            : '#ffffff',
          color: isLoadingQuestion || !currentDialogueQuestion 
            ? '#888888' 
            : '#2d1b4e',
          boxSizing: 'border-box',
          cursor: isLoadingQuestion || !currentDialogueQuestion ? 'not-allowed' : 'text',
          fontWeight: '500',
          boxShadow: isLoadingQuestion || !currentDialogueQuestion 
            ? '0 2px 8px rgba(0, 0, 0, 0.1)' 
            : '0 4px 15px rgba(0, 0, 0, 0.2)',
        }}
      />

      <div
        style={{
          marginTop: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <button
          type="button"
          onClick={handleSkip}
          style={{
            flex: 1,
            padding: '10px 12px',
            fontSize: '13px',
            backgroundColor: 'rgba(255, 255, 255, 0.25)',
            color: '#ffffff',
            borderRadius: '8px',
            border: '2px solid rgba(255,255,255,0.4)',
            cursor: 'pointer',
            fontWeight: '600',
            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.35)';
            e.target.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
            e.target.style.transform = 'translateY(0)';
          }}
        >
          Skip
        </button>
        <button
          type="button"
          onClick={handleNext}
          disabled={isLoadingQuestion || !currentDialogueAnswer.trim()}
          style={{
            flex: 1,
            padding: '10px 12px',
            fontSize: '13px',
            backgroundColor: isLoadingQuestion || !currentDialogueAnswer.trim()
              ? 'rgba(255, 255, 255, 0.4)'
              : '#ffffff',
            color: isLoadingQuestion || !currentDialogueAnswer.trim()
              ? '#888888'
              : '#2d1b4e',
            borderRadius: '8px',
            border: isLoadingQuestion || !currentDialogueAnswer.trim()
              ? '2px solid rgba(255,255,255,0.3)'
              : '2px solid rgba(255,255,255,0.5)',
            cursor: isLoadingQuestion || !currentDialogueAnswer.trim() ? 'not-allowed' : 'pointer',
            fontWeight: 700,
            boxShadow: isLoadingQuestion || !currentDialogueAnswer.trim()
              ? '0 2px 8px rgba(0, 0, 0, 0.1)'
              : '0 4px 15px rgba(0, 0, 0, 0.25)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            if (!isLoadingQuestion && currentDialogueAnswer.trim()) {
              e.target.style.transform = 'translateY(-1px)';
              e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.3)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isLoadingQuestion && currentDialogueAnswer.trim()) {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.25)';
            }
          }}
        >
          Next Question
        </button>
        <button
          type="button"
          onClick={handleFinish}
          disabled={isLoadingQuestion}
          style={{
            flex: 1,
            padding: '10px 12px',
            fontSize: '13px',
            backgroundColor: isLoadingQuestion
              ? 'rgba(255, 200, 200, 0.5)'
              : '#ff6b6b',
            color: '#ffffff',
            borderRadius: '8px',
            border: isLoadingQuestion
              ? '2px solid rgba(255, 200, 200, 0.5)'
              : '2px solid rgba(255, 107, 107, 0.8)',
            cursor: isLoadingQuestion ? 'not-allowed' : 'pointer',
            fontWeight: 700,
            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
            boxShadow: isLoadingQuestion
              ? '0 2px 8px rgba(0, 0, 0, 0.1)'
              : '0 4px 15px rgba(255, 107, 107, 0.4)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            if (!isLoadingQuestion) {
              e.target.style.backgroundColor = '#ff5252';
              e.target.style.transform = 'translateY(-1px)';
              e.target.style.boxShadow = '0 6px 20px rgba(255, 107, 107, 0.5)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isLoadingQuestion) {
              e.target.style.backgroundColor = '#ff6b6b';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 15px rgba(255, 107, 107, 0.4)';
            }
          }}
        >
          Finish
        </button>
      </div>
    </div>
  );
}

// Test component for TongYiqianwen detection
export function TongYiqianwenDetector() {
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);

    try {
      const result = await detectTongYiqianwenProvider(API_BASE_URL);
      setTestResult(result);
    } catch (error) {
      setTestResult({
        provider: 'unknown',
        isTongYiqianwen: false,
        evidence: [`❌ Test failed: ${error.message}`],
        confidence: 'none',
        details: { error: error.message },
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '700px',
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        borderRadius: '16px',
        padding: '18px 20px',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.18)',
        border: '1px solid rgba(255, 255, 255, 0.35)',
        marginBottom: '18px',
      }}
    >
      <div
        style={{
          fontSize: '16px',
          fontWeight: 600,
          color: '#fff',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span>🔍</span>
        <span>TongYiqianwen Detection Test</span>
      </div>

      <button
        type="button"
        onClick={handleTest}
        disabled={isTesting}
        style={{
          padding: '10px 16px',
          fontSize: '13px',
          borderRadius: '8px',
          border: 'none',
          cursor: isTesting ? 'not-allowed' : 'pointer',
          backgroundColor: isTesting
            ? 'rgba(255, 255, 255, 0.5)'
            : 'rgba(255, 255, 255, 0.95)',
          color: '#4a3b6f',
          fontWeight: 600,
          width: '100%',
          marginBottom: testResult ? '12px' : '0',
        }}
      >
        {isTesting ? 'Testing...' : 'Test TongYiqianwen Usage'}
      </button>

      {testResult && (
        <div
          style={{
            marginTop: '12px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.95)',
          }}
        >
          <div
            style={{
              marginBottom: '8px',
              fontSize: '14px',
              fontWeight: 600,
              color: testResult.isTongYiqianwen ? '#4ade80' : '#fbbf24',
            }}
          >
            {testResult.isTongYiqianwen ? (
              <>✅ Using TongYiqianwen (通义千问)</>
            ) : (
              <>⚠️ Provider: {testResult.provider === 'unknown' ? 'Unknown' : testResult.provider}</>
            )}
          </div>

          <div style={{ marginBottom: '6px', opacity: 0.9 }}>
            <strong>Confidence:</strong> {testResult.confidence}
          </div>

          {testResult.evidence && testResult.evidence.length > 0 && (
            <div style={{ marginTop: '8px' }}>
              <strong>Evidence:</strong>
              <ul style={{ marginTop: '4px', paddingLeft: '20px', marginBottom: '0' }}>
                {testResult.evidence.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {testResult.details && Object.keys(testResult.details).length > 0 && (
            <div style={{ marginTop: '8px' }}>
              <strong>Details:</strong>
              <pre
                style={{
                  marginTop: '4px',
                  padding: '6px',
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  overflow: 'auto',
                  maxHeight: '100px',
                }}
              >
                {JSON.stringify(testResult.details, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// A standalone page for AI Deep Dialogue
// Triggered after a user writes a short log entry.
export default function AIDeepDailog() {
  const [entryText, setEntryText] = useState('');

  // Deep Dialogue state
  const [isDeepDialogueActive, setIsDeepDialogueActive] = useState(false);
  const [questionNumber, setQuestionNumber] = useState(0); // Current question number (0 = not started, 1+ = active Q&A)
  const [currentDialogueQuestion, setCurrentDialogueQuestion] = useState('');
  const [currentDialogueAnswer, setCurrentDialogueAnswer] = useState('');
  const [dialogueHistory, setDialogueHistory] = useState([]); // {question, answer}
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [apiError, setApiError] = useState('');
  const [showDialogueSummary, setShowDialogueSummary] = useState(false); // Show summary after finishing
  const [completedDialogueHistory, setCompletedDialogueHistory] = useState([]); // Store completed dialogue

  // API endpoint - adjust if your backend runs on different port
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  // Call AI API to generate question
  // This function supports unlimited questions - the dialogue continues until user clicks "Finish"
  // Each question is generated based on the conversation history, allowing for deep exploration
  const generateQuestionFromAI = async (step, emotion, spokenText, history) => {
    setIsLoadingQuestion(true);
    setApiError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/deep-dialogue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emotion: emotion || 'reflective',
          spokenText: (spokenText || entryText || '').trim(),
          dialogueHistory: history, // Pass full conversation history for context-aware questions
          step, // Step number (1, 2, 3, 4, ...) - supports unlimited questions
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.question || '';
    } catch (error) {
      console.error('Error calling AI API:', error);
      setApiError(`Failed to generate question: ${error.message}`);
      // Fallback to static question if API fails
      return getFallbackQuestion(step, 'reflective', entryText, history);
    } finally {
      setIsLoadingQuestion(false);
    }
  };

  // Fallback questions if API fails
  // Supports unlimited questions - cycles through fallback questions if needed
  const getFallbackQuestion = (step, emotion, spokenTextParam = '', history = []) => {
    if (step === 1) {
      const base = `You wrote about your experience.`;
      const context = spokenTextParam
        ? ` In your own words: "${spokenTextParam}".`
        : '';
      return (
        base +
        context +
        ' If you look at today, what specific moment or situation most strongly triggered how you feel right now?'
      );
    } else {
      // Generate follow-up questions - supports unlimited questions by cycling
      const followUpQuestions = [
        `What do you feel you most need right now—from yourself or from others—to take one small helpful step?`,
        `How does this feeling show up in your body? What physical sensations do you notice?`,
        `If you could change one thing about this situation, what would it be?`,
        `What would you tell a friend who was feeling this way?`,
        `What strengths or resources do you have that could help you navigate this?`,
        `What patterns do you notice in how you're responding to this situation?`,
        `What would help you feel more supported or understood right now?`,
        `What's one small action you could take that would make a difference?`,
        `How do you want to feel instead, and what would need to change for that?`,
        `What have you learned about yourself from this experience?`,
      ];
      // Cycle through follow-up questions - allows unlimited questions
      const questionIndex = (step - 2) % followUpQuestions.length;
      return followUpQuestions[questionIndex];
    }
  };

  const canStart = entryText.trim().length > 0;

  const handleStart = async () => {
    if (!canStart) return;
    setIsDeepDialogueActive(true);
    setQuestionNumber(1);
    setCurrentDialogueAnswer('');
    setDialogueHistory([]);
    setApiError('');

    // Generate first question from AI
    const firstQ = await generateQuestionFromAI(1, 'reflective', entryText, []);
    if (firstQ) {
      setCurrentDialogueQuestion(firstQ);
    }
  };

  const handleSkip = () => {
    setIsDeepDialogueActive(false);
    setQuestionNumber(0);
    setCurrentDialogueQuestion('');
    setCurrentDialogueAnswer('');
  };

  const handleNext = async () => {
    if (!currentDialogueAnswer.trim()) return;

    // Save current Q&A
    const updatedHistory = [
      ...dialogueHistory,
      {
        question: currentDialogueQuestion,
        answer: currentDialogueAnswer.trim(),
      },
    ];
    setDialogueHistory(updatedHistory);

    // Generate next question from AI
    const nextQuestionNumber = questionNumber + 1;
    setQuestionNumber(nextQuestionNumber);
    setCurrentDialogueAnswer('');
    
    // Generate next question from AI
    const nextQ = await generateQuestionFromAI(nextQuestionNumber, 'reflective', entryText, updatedHistory);
    if (nextQ) {
      setCurrentDialogueQuestion(nextQ);
    }
  };

  const handleFinish = () => {
    // Save final Q&A before finishing
    let finalHistory = [...dialogueHistory];
    
    // If there's a current answer, add it to history
    if (currentDialogueAnswer.trim() && currentDialogueQuestion) {
      finalHistory = [
        ...dialogueHistory,
        {
          question: currentDialogueQuestion,
          answer: currentDialogueAnswer.trim(),
        },
      ];
    }

    // Store completed dialogue and show summary
    if (finalHistory.length > 0) {
      setCompletedDialogueHistory(finalHistory);
      setShowDialogueSummary(true);
    }

    // Close active dialogue
    setIsDeepDialogueActive(false);
    setQuestionNumber(0);
    setCurrentDialogueQuestion('');
    setCurrentDialogueAnswer('');
  };

  const handleCloseSummary = () => {
    setShowDialogueSummary(false);
    setCompletedDialogueHistory([]);
    setDialogueHistory([]);
    setEntryText(''); // Reset entry text for new dialogue
  };

  // Show dialogue summary if finished
  if (showDialogueSummary && completedDialogueHistory.length > 0) {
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
        <div
          style={{
            width: '100%',
            maxWidth: '700px',
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
            borderRadius: '16px',
            padding: '24px',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.18)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span style={{ fontSize: '24px', lineHeight: 1 }}>📋</span>
              <h2
                style={{
                  margin: 0,
                  color: '#ffffff',
                  fontSize: '26px',
                  fontWeight: 700,
                  textShadow: '0 2px 6px rgba(0,0,0,0.4)',
                }}
              >
                Dialogue Summary
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCloseSummary}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                color: '#fff',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.3)',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              Start New Dialogue
            </button>
          </div>

          <div
            style={{
              maxHeight: '60vh',
              overflowY: 'auto',
              padding: '20px',
              backgroundColor: 'rgba(0, 0, 0, 0.35)',
              borderRadius: '12px',
              marginBottom: '16px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
            }}
          >
            {completedDialogueHistory.map((item, index) => (
              <div
                key={index}
                style={{
                  marginBottom: '28px',
                  paddingBottom: '28px',
                  borderBottom: index < completedDialogueHistory.length - 1 
                    ? '1px solid rgba(255,255,255,0.2)' 
                    : 'none',
                }}
              >
                <div
                  style={{
                    fontSize: '13px',
                    color: '#ffffff',
                    marginBottom: '10px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                  }}
                >
                  Question {index + 1}
                </div>
                <div
                  style={{
                    fontSize: '15px',
                    color: '#ffffff',
                    marginBottom: '14px',
                    fontWeight: 600,
                    lineHeight: '1.7',
                    textShadow: '0 1px 3px rgba(0,0,0,0.4)',
                  }}
                >
                  <span style={{ color: '#ffd700', fontWeight: 700, marginRight: '8px', fontSize: '16px' }}>Q:</span> 
                  {item.question}
                </div>
                <div
                  style={{
                    fontSize: '15px',
                    color: '#ffffff',
                    lineHeight: '1.7',
                    paddingLeft: '18px',
                    borderLeft: '3px solid rgba(255, 215, 0, 0.6)',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    padding: '14px 18px',
                    borderRadius: '8px',
                    textShadow: '0 1px 3px rgba(0,0,0,0.4)',
                  }}
                >
                  <span style={{ color: '#87ceeb', fontWeight: 700, marginRight: '8px', fontSize: '16px' }}>A:</span> 
                  {item.answer}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: '16px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '10px',
              fontSize: '14px',
              color: '#ffffff',
              textAlign: 'center',
              fontWeight: 600,
              border: '1px solid rgba(255, 255, 255, 0.3)',
              textShadow: '0 1px 3px rgba(0,0,0,0.3)',
            }}
          >
            <strong>Total Questions Answered:</strong> <span style={{ color: '#ffd700', fontSize: '16px', fontWeight: 700 }}>{completedDialogueHistory.length}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        minWidth: '100vw',
        // Fallback gradient background (healthcare theme)
        background: 'linear-gradient(135deg, rgba(135, 206, 235, 0.9) 0%, rgba(176, 224, 230, 0.9) 50%, rgba(240, 248, 255, 0.95) 100%)',
        // Healthcare-themed background image overlay
        backgroundImage: `
          url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=1920&q=80'),
          linear-gradient(135deg, rgba(135, 206, 235, 0.75) 0%, rgba(176, 224, 230, 0.75) 50%, rgba(240, 248, 255, 0.75) 100%)
        `,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.6s',
        padding: '20px',
        position: 'relative',
      }}
    >
      <h2
        style={{
          marginBottom: '20px',
          color: '#fff',
          fontSize: '28px',
          fontWeight: 600,
          textShadow: '0 2px 4px rgba(0,0,0,0.2)',
        }}
      >
        AI Deep Dialogue
      </h2>

      {/* TongYiqianwen Detection Test */}
      <TongYiqianwenDetector />

      {/* Log entry input */}
      <div
        style={{
          width: '100%',
          maxWidth: '700px',
          backgroundColor: 'rgba(255, 255, 255, 0.16)',
          borderRadius: '16px',
          padding: '18px 20px',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.18)',
          border: '1px solid rgba(255, 255, 255, 0.35)',
          marginBottom: '18px',
        }}
      >
        <div
          style={{
            fontSize: '14px',
            color: 'rgba(255,255,255,0.95)',
            marginBottom: '8px',
            fontWeight: 500,
          }}
        >
          1. Write a short log of what happened and how you feel
        </div>
        <textarea
          value={entryText}
          onChange={(e) => setEntryText(e.target.value)}
          placeholder="Describe the situation, what happened, and how you feel..."
          rows={4}
          style={{
            width: '100%',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.4)',
            padding: '10px 12px',
            fontSize: '13px',
            resize: 'vertical',
            outline: 'none',
            backgroundColor: 'rgba(255,255,255,0.96)',
            color: '#4a3b6f',
            boxSizing: 'border-box',
          }}
        />
        <button
          type="button"
          onClick={handleStart}
          disabled={!canStart}
          style={{
            marginTop: '10px',
            padding: '8px 14px',
            fontSize: '13px',
            borderRadius: '8px',
            border: 'none',
            cursor: canStart ? 'pointer' : 'default',
            backgroundColor: canStart ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.6)',
            color: '#4a3b6f',
            fontWeight: 600,
          }}
        >
          Start Deep Dialogue
        </button>
      </div>

      {/* Deep Dialogue Q&A */}
      {isDeepDialogueActive && questionNumber > 0 && (
        <div
          style={{
            width: '100%',
            maxWidth: '700px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            padding: '20px 22px',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 10px 35px rgba(0, 0, 0, 0.25), 0 5px 15px rgba(0, 0, 0, 0.15)',
            border: '2px solid rgba(255, 255, 255, 0.4)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '10px',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontSize: '18px',
                lineHeight: 1,
              }}
            >
              🧠
            </span>
            <div
              style={{
                fontWeight: 700,
                fontSize: '16px',
                color: '#ffffff',
                textShadow: '0 2px 5px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
              }}
            >
              Guided Reflection
            </div>
            <span
              style={{
                fontSize: '12px',
                color: '#ffffff',
                marginLeft: 'auto',
                fontWeight: '600',
                textShadow: '0 2px 4px rgba(0,0,0,0.4)',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                padding: '4px 10px',
                borderRadius: '6px',
                border: '1px solid rgba(255, 255, 255, 0.3)',
              }}
            >
              {`Question ${questionNumber}`}
            </span>
          </div>

          {isLoadingQuestion && (
            <div
              style={{
                marginBottom: '10px',
                fontSize: '14px',
                color: '#ffffff',
                fontStyle: 'italic',
                textAlign: 'center',
                padding: '12px',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                fontWeight: '500',
                textShadow: '0 2px 4px rgba(0,0,0,0.4)',
              }}
            >
              🤖 AI is thinking...
            </div>
          )}

          {apiError && (
            <div
              style={{
                marginBottom: '10px',
                padding: '10px 12px',
                fontSize: '12px',
                color: '#ffffff',
                backgroundColor: 'rgba(255, 0, 0, 0.35)',
                borderRadius: '8px',
                border: '2px solid rgba(255, 0, 0, 0.5)',
                fontWeight: '600',
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                boxShadow: '0 4px 12px rgba(255, 0, 0, 0.2)',
              }}
            >
              ⚠️ {apiError} (Using fallback question)
            </div>
          )}

          {dialogueHistory.length > 0 && (
            <div
              style={{
                marginBottom: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'rgba(0, 0, 0, 0.4)',
                maxHeight: '120px',
                overflowY: 'auto',
                fontSize: '13px',
                border: '2px solid rgba(255, 255, 255, 0.2)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
              }}
            >
              {dialogueHistory.map((item, index) => (
                <div key={index} style={{ marginBottom: '10px', paddingBottom: '10px', borderBottom: index < dialogueHistory.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                  <div style={{ 
                    fontWeight: 600, 
                    color: '#ffffff', 
                    textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                    marginBottom: '4px',
                    lineHeight: '1.5'
                  }}>
                    <span style={{ color: '#ffd700', fontWeight: 700, fontSize: '14px', marginRight: '6px' }}>Q:</span> 
                    {item.question}
                  </div>
                  <div style={{ 
                    marginTop: '6px', 
                    color: '#ffffff', 
                    textShadow: '0 2px 4px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.3)',
                    paddingLeft: '12px',
                    borderLeft: '2px solid rgba(135, 206, 235, 0.5)',
                    lineHeight: '1.5'
                  }}>
                    <span style={{ color: '#87ceeb', fontWeight: 700, fontSize: '14px', marginRight: '6px' }}>A:</span> 
                    {item.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          {currentDialogueQuestion && !isLoadingQuestion && (
            <div
              style={{
                marginBottom: '12px',
                fontSize: '15px',
                color: '#ffffff',
                textAlign: 'left',
                fontWeight: 600,
                lineHeight: '1.7',
                textShadow: '0 2px 6px rgba(0,0,0,0.5), 0 1px 3px rgba(0,0,0,0.4)',
                padding: '14px 16px',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                borderRadius: '10px',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              }}
            >
              {currentDialogueQuestion}
            </div>
          )}

          <textarea
            value={currentDialogueAnswer}
            onChange={(e) => setCurrentDialogueAnswer(e.target.value)}
            placeholder={isLoadingQuestion ? "Waiting for AI question..." : "Type your reflection here..."}
            disabled={isLoadingQuestion || !currentDialogueQuestion}
            rows={3}
            style={{
              width: '100%',
              borderRadius: '10px',
              border: isLoadingQuestion || !currentDialogueQuestion 
                ? '2px solid rgba(255,255,255,0.3)' 
                : '2px solid rgba(255,255,255,0.5)',
              padding: '12px 14px',
              fontSize: '14px',
              resize: 'vertical',
              outline: 'none',
              backgroundColor: isLoadingQuestion || !currentDialogueQuestion 
                ? 'rgba(255,255,255,0.8)' 
                : '#ffffff',
              color: isLoadingQuestion || !currentDialogueQuestion 
                ? '#888888' 
                : '#2d1b4e',
              boxSizing: 'border-box',
              cursor: isLoadingQuestion || !currentDialogueQuestion ? 'not-allowed' : 'text',
              fontWeight: '500',
              boxShadow: isLoadingQuestion || !currentDialogueQuestion 
                ? '0 2px 8px rgba(0, 0, 0, 0.1)' 
                : '0 4px 15px rgba(0, 0, 0, 0.2)',
            }}
          />

          <div
            style={{
              marginTop: '10px',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <button
              type="button"
              onClick={handleSkip}
              style={{
                flex: 1,
                padding: '10px 12px',
                fontSize: '13px',
                backgroundColor: 'rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                borderRadius: '8px',
                border: '2px solid rgba(255,255,255,0.4)',
                cursor: 'pointer',
                fontWeight: '600',
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.35)';
                e.target.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={isLoadingQuestion || !currentDialogueAnswer.trim()}
              style={{
                flex: 1,
                padding: '10px 12px',
                fontSize: '13px',
                backgroundColor: isLoadingQuestion || !currentDialogueAnswer.trim()
                  ? 'rgba(255, 255, 255, 0.4)'
                  : '#ffffff',
                color: isLoadingQuestion || !currentDialogueAnswer.trim()
                  ? '#888888'
                  : '#2d1b4e',
                borderRadius: '8px',
                border: isLoadingQuestion || !currentDialogueAnswer.trim()
                  ? '2px solid rgba(255,255,255,0.3)'
                  : '2px solid rgba(255,255,255,0.5)',
                cursor: isLoadingQuestion || !currentDialogueAnswer.trim() ? 'not-allowed' : 'pointer',
                fontWeight: 700,
                boxShadow: isLoadingQuestion || !currentDialogueAnswer.trim()
                  ? '0 2px 8px rgba(0, 0, 0, 0.1)'
                  : '0 4px 15px rgba(0, 0, 0, 0.25)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (!isLoadingQuestion && currentDialogueAnswer.trim()) {
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isLoadingQuestion && currentDialogueAnswer.trim()) {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.25)';
                }
              }}
            >
              Next Question
            </button>
            <button
              type="button"
              onClick={handleFinish}
              disabled={isLoadingQuestion}
              style={{
                flex: 1,
                padding: '10px 12px',
                fontSize: '13px',
                backgroundColor: isLoadingQuestion
                  ? 'rgba(255, 200, 200, 0.5)'
                  : '#ff6b6b',
                color: '#ffffff',
                borderRadius: '8px',
                border: isLoadingQuestion
                  ? '2px solid rgba(255, 200, 200, 0.5)'
                  : '2px solid rgba(255, 107, 107, 0.8)',
                cursor: isLoadingQuestion ? 'not-allowed' : 'pointer',
                fontWeight: 700,
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                boxShadow: isLoadingQuestion
                  ? '0 2px 8px rgba(0, 0, 0, 0.1)'
                  : '0 4px 15px rgba(255, 107, 107, 0.4)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (!isLoadingQuestion) {
                  e.target.style.backgroundColor = '#ff5252';
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(255, 107, 107, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isLoadingQuestion) {
                  e.target.style.backgroundColor = '#ff6b6b';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 15px rgba(255, 107, 107, 0.4)';
                }
              }}
            >
              Finish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
