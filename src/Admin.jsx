import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { t, setLanguage, getLanguage } from './i18n';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function Admin() {
  const location = useLocation();
  const currentLang = getLanguage();
  const [sessions, setSessions] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
    loadStatistics();
  }, []);

  const loadSessions = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions`);
      if (response.ok) {
        const data = await response.json();
        setSessions(data);
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStatistics = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/statistics`);
      if (response.ok) {
        const data = await response.json();
        setStatistics(data);
      }
    } catch (error) {
      console.error('Error loading statistics:', error);
    }
  };

  const loadSessionDetails = async (sessionId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}`);
      if (response.ok) {
        const data = await response.json();
        setSelectedSession(data);
      }
    } catch (error) {
      console.error('Error loading session details:', error);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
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

      <div style={{ 
        maxWidth: '100%', 
        margin: '0 auto',
        paddingTop: '60px',
        paddingBottom: '40px',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header with Title and Statistics */}
        <div style={{ marginBottom: '20px', padding: '0 20px' }}>
          <h1 style={{ 
            color: '#fff', 
            marginBottom: '20px', 
            fontSize: '36px', 
            fontWeight: '700',
            textShadow: '0 4px 10px rgba(0,0,0,0.3)',
            letterSpacing: '1px'
          }}>
            📊 {t('admin')}
          </h1>
          
          {/* Statistics Bar */}
          {statistics && (
            <div style={{ 
              display: 'flex', 
              gap: '15px',
              flexWrap: 'wrap',
            }}>
              <div style={{
                padding: '12px 20px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderRadius: '10px',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.5)',
              }}>
                <div style={{ fontSize: '11px', color: '#667eea', fontWeight: '600', marginBottom: '4px' }}>
                  {t('totalSessions')}
                </div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#333' }}>
                  {statistics.totalSessions}
                </div>
              </div>
              <div style={{
                padding: '12px 20px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderRadius: '10px',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.5)',
              }}>
                <div style={{ fontSize: '11px', color: '#764ba2', fontWeight: '600', marginBottom: '4px' }}>
                  {t('totalQAPairs')}
                </div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#333' }}>
                  {statistics.totalQAPairs}
                </div>
              </div>
              <div style={{
                padding: '12px 20px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderRadius: '10px',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.5)',
              }}>
                <div style={{ fontSize: '11px', color: '#f093fb', fontWeight: '600', marginBottom: '4px' }}>
                  {t('totalETBSummaries')}
                </div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#333' }}>
                  {statistics.totalETBSummaries}
                </div>
              </div>
              <div style={{
                padding: '12px 20px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderRadius: '10px',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.5)',
              }}>
                <div style={{ fontSize: '11px', color: '#4facfe', fontWeight: '600', marginBottom: '4px' }}>
                  {t('totalTasks')}
                </div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#333' }}>
                  {statistics.totalTasks}
                </div>
              </div>
              <div style={{
                padding: '12px 20px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderRadius: '10px',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.5)',
              }}>
                <div style={{ fontSize: '11px', color: '#43e97b', fontWeight: '600', marginBottom: '4px' }}>
                  {t('completedTasks')}
                </div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: '#333' }}>
                  {statistics.completedTasks}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Content: Left-Right Layout */}
        <div style={{ 
          display: 'flex', 
          gap: '20px',
          padding: '0 20px 20px 20px',
          alignItems: 'flex-start',
        }}>
          {/* Left Panel: Sessions List */}
          <div
            style={{
              width: '400px',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.2)',
              border: '3px solid rgba(255, 255, 255, 0.5)',
            }}
          >
            <h2 style={{ 
              marginBottom: '20px', 
              color: '#333',
              fontSize: '22px',
              fontWeight: '700',
              borderBottom: '3px solid #667eea',
              paddingBottom: '10px',
            }}>
              📋 {t('sessions')} ({sessions.length})
            </h2>
            <div>
              {loading ? (
                <div style={{ 
                  padding: '40px', 
                  textAlign: 'center', 
                  fontSize: '16px', 
                  color: '#666',
                  fontWeight: '600'
                }}>
                  ⏳ Loading...
                </div>
              ) : sessions.length === 0 ? (
                <div style={{ 
                  padding: '40px', 
                  textAlign: 'center', 
                  fontSize: '16px', 
                  color: '#666',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '12px',
                  fontWeight: '600'
                }}>
                  📭 {t('noSessions')}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => loadSessionDetails(session.id)}
                      style={{
                        padding: '16px',
                        border: selectedSession?.id === session.id 
                          ? '3px solid #667eea' 
                          : '2px solid #ddd',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        backgroundColor: selectedSession?.id === session.id 
                          ? 'rgba(102, 126, 234, 0.1)' 
                          : '#fff',
                        boxShadow: selectedSession?.id === session.id
                          ? '0 6px 20px rgba(102, 126, 234, 0.3)'
                          : '0 2px 8px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.3s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (selectedSession?.id !== session.id) {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.2)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (selectedSession?.id !== session.id) {
                          e.currentTarget.style.borderColor = '#ddd';
                          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }
                      }}
                    >
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '8px',
                        marginBottom: '10px'
                      }}>
                        <span style={{ fontSize: '20px' }}>💭</span>
                        <div style={{ 
                          fontSize: '18px', 
                          fontWeight: '700', 
                          color: '#333',
                          textTransform: 'capitalize',
                          flex: 1
                        }}>
                          {session.emotion}
                        </div>
                      </div>
                      <div style={{ 
                        display: 'flex', 
                        gap: '8px',
                        marginBottom: '10px'
                      }}>
                        <div style={{
                          padding: '6px 10px',
                          backgroundColor: '#f0f7ff',
                          borderRadius: '6px',
                          border: '1px solid #667eea',
                          flex: 1,
                        }}>
                          <div style={{ fontSize: '10px', color: '#667eea', fontWeight: '600', marginBottom: '2px' }}>
                            Q&A
                          </div>
                          <div style={{ fontSize: '18px', fontWeight: '700', color: '#333' }}>
                            {session.qa_count || 0}
                          </div>
                        </div>
                        <div style={{
                          padding: '6px 10px',
                          backgroundColor: '#f0fff4',
                          borderRadius: '6px',
                          border: '1px solid #43e97b',
                          flex: 1,
                        }}>
                          <div style={{ fontSize: '10px', color: '#43e97b', fontWeight: '600', marginBottom: '2px' }}>
                            ETB
                          </div>
                          <div style={{ fontSize: '18px', fontWeight: '700', color: '#333' }}>
                            {session.has_etb ? '✓' : '○'}
                          </div>
                        </div>
                        <div style={{
                          padding: '6px 10px',
                          backgroundColor: '#fff4f0',
                          borderRadius: '6px',
                          border: '1px solid #f093fb',
                          flex: 1,
                        }}>
                          <div style={{ fontSize: '10px', color: '#f093fb', fontWeight: '600', marginBottom: '2px' }}>
                            TASKS
                          </div>
                          <div style={{ fontSize: '18px', fontWeight: '700', color: '#333' }}>
                            {session.task_count || 0}
                          </div>
                        </div>
                      </div>
                      <div style={{ 
                        fontSize: '11px', 
                        color: '#666',
                        paddingTop: '8px',
                        borderTop: '1px solid #eee'
                      }}>
                        📅 {new Date(session.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Session Details */}
          <div
            style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              borderRadius: '16px',
              padding: '25px',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.2)',
              border: '3px solid rgba(255, 255, 255, 0.5)',
            }}
          >
            {selectedSession ? (
              <>
                <h2 style={{ 
                  marginBottom: '20px', 
                  color: '#333',
                  fontSize: '24px',
                  fontWeight: '700',
                  borderBottom: '3px solid #667eea',
                  paddingBottom: '10px',
                }}>
                  🔍 Session Details
                </h2>
                <div>
            
            {selectedSession.etbSummary && selectedSession.etbSummary !== null && (
              <div style={{ 
                marginBottom: '30px', 
                padding: '25px', 
                backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '12px',
                border: '3px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 6px 20px rgba(102, 126, 234, 0.3)',
              }}>
                <h3 style={{ 
                  marginBottom: '20px', 
                  color: '#fff',
                  fontSize: '22px',
                  fontWeight: '700',
                  textShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}>
                  💭 {t('emotionCard')}
                </h3>
                <div style={{ 
                  marginBottom: '15px',
                  padding: '15px',
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  backdropFilter: 'blur(10px)',
                }}>
                  <div style={{ 
                    fontSize: '12px', 
                    color: '#fff', 
                    fontWeight: '700', 
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    opacity: 0.9
                  }}>
                    {t('emotion')}
                  </div>
                  <div style={{ 
                    fontSize: '24px', 
                    fontWeight: '700', 
                    color: '#fff',
                    textTransform: 'capitalize',
                    textShadow: '0 2px 4px rgba(0,0,0,0.2)'
                  }}>
                    {selectedSession.etbSummary.emotion}
                  </div>
                </div>
                <div style={{ 
                  marginBottom: '15px',
                  padding: '15px',
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  backdropFilter: 'blur(10px)',
                }}>
                  <div style={{ 
                    fontSize: '12px', 
                    color: '#fff', 
                    fontWeight: '700', 
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    opacity: 0.9
                  }}>
                    {t('thought')}
                  </div>
                  <div style={{ 
                    fontSize: '16px', 
                    color: '#fff',
                    lineHeight: '1.6',
                    textShadow: '0 1px 2px rgba(0,0,0,0.2)'
                  }}>
                    {selectedSession.etbSummary.thought}
                  </div>
                </div>
                <div style={{ 
                  padding: '15px',
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  backdropFilter: 'blur(10px)',
                }}>
                  <div style={{ 
                    fontSize: '12px', 
                    color: '#fff', 
                    fontWeight: '700', 
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    opacity: 0.9
                  }}>
                    {t('behavior')}
                  </div>
                  <div style={{ 
                    fontSize: '16px', 
                    color: '#fff',
                    lineHeight: '1.6',
                    textShadow: '0 1px 2px rgba(0,0,0,0.2)'
                  }}>
                    {selectedSession.etbSummary.behavior}
                  </div>
                </div>
              </div>
            )}

            {selectedSession.qaPairs && selectedSession.qaPairs.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ 
                  marginBottom: '20px', 
                  color: '#333',
                  fontSize: '22px',
                  fontWeight: '700',
                  borderBottom: '2px solid #667eea',
                  paddingBottom: '10px'
                }}>
                  💬 Q&A Pairs ({selectedSession.qaPairs.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {selectedSession.qaPairs.map((qa, idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        padding: '20px', 
                        backgroundColor: '#f8f9fa',
                        borderRadius: '12px',
                        border: '2px solid #e9ecef',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        marginBottom: '12px'
                      }}>
                        <span style={{
                          fontSize: '18px',
                          fontWeight: '700',
                          color: '#667eea',
                          backgroundColor: 'rgba(102, 126, 234, 0.1)',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          minWidth: '50px',
                          textAlign: 'center'
                        }}>
                          Q{qa.question_number}
                        </span>
                        <div style={{ 
                          fontSize: '16px', 
                          fontWeight: '600', 
                          color: '#333',
                          flex: 1
                        }}>
                          {qa.question}
                        </div>
                      </div>
                      <div style={{
                        paddingLeft: '70px',
                        paddingTop: '12px',
                        borderTop: '2px solid #e9ecef',
                        marginTop: '12px'
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px'
                        }}>
                          <span style={{
                            fontSize: '18px',
                            fontWeight: '700',
                            color: '#43e97b',
                            backgroundColor: 'rgba(67, 233, 123, 0.1)',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            minWidth: '50px',
                            textAlign: 'center'
                          }}>
                            A{qa.question_number}
                          </span>
                          <div style={{ 
                            fontSize: '16px', 
                            color: '#555',
                            lineHeight: '1.6',
                            flex: 1
                          }}>
                            {qa.answer}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(!selectedSession.qaPairs || selectedSession.qaPairs.length === 0) && (
              <div style={{ 
                marginBottom: '30px',
                padding: '25px',
                backgroundColor: '#fff3cd',
                borderRadius: '12px',
                border: '2px solid #ffc107',
                textAlign: 'center',
                color: '#856404'
              }}>
                <div style={{ fontSize: '36px', marginBottom: '10px' }}>💬</div>
                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '5px', color: '#856404' }}>
                  Q&A Pairs {t('notAvailable') || 'Not Available'}
                </div>
                <div style={{ fontSize: '14px', color: '#856404', opacity: 0.8 }}>
                  This session doesn't have any Q&A pairs (dialogue pairs) yet.
                </div>
              </div>
            )}

            {(!selectedSession.etbSummary || selectedSession.etbSummary === null) && (
              <div style={{ 
                marginBottom: '30px',
                padding: '25px',
                backgroundColor: '#fff3cd',
                borderRadius: '12px',
                border: '2px solid #ffc107',
                textAlign: 'center',
                color: '#856404'
              }}>
                <div style={{ fontSize: '36px', marginBottom: '10px' }}>💭</div>
                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '5px', color: '#856404' }}>
                  {t('emotionCard')} {t('notAvailable') || 'Not Available'}
                </div>
                <div style={{ fontSize: '14px', color: '#856404', opacity: 0.8 }}>
                  This session doesn't have an ETB summary yet.
                </div>
              </div>
            )}

            {(!selectedSession.tasks || !Array.isArray(selectedSession.tasks) || selectedSession.tasks.length === 0) && (
              <div style={{ 
                marginBottom: '30px',
                padding: '25px',
                backgroundColor: '#fff3cd',
                borderRadius: '12px',
                border: '2px solid #ffc107',
                textAlign: 'center',
                color: '#856404'
              }}>
                <div style={{ fontSize: '36px', marginBottom: '10px' }}>✨</div>
                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '5px', color: '#856404' }}>
                  {t('tasks')} {t('notAvailable') || 'Not Available'}
                </div>
                <div style={{ fontSize: '14px', color: '#856404', opacity: 0.8 }}>
                  This session doesn't have any action suggestions (tasks) yet.
                </div>
              </div>
            )}

            {(!selectedSession.qaPairs || selectedSession.qaPairs.length === 0) && 
             (!selectedSession.etbSummary || selectedSession.etbSummary === null) && 
             (!selectedSession.tasks || !Array.isArray(selectedSession.tasks) || selectedSession.tasks.length === 0) && (
              <div style={{ 
                marginBottom: '30px',
                padding: '30px',
                backgroundColor: '#f8f9fa',
                borderRadius: '12px',
                border: '2px dashed #dee2e6',
                textAlign: 'center',
                color: '#6c757d'
              }}>
                <div style={{ fontSize: '48px', marginBottom: '15px' }}>📝</div>
                <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '10px', color: '#495057' }}>
                  No dialogue data available
                </div>
                <div style={{ fontSize: '14px', color: '#6c757d' }}>
                  This session doesn't have any Q&A pairs, ETB summary, or tasks yet.
                </div>
              </div>
            )}

            {selectedSession.tasks && Array.isArray(selectedSession.tasks) && selectedSession.tasks.length > 0 && (
              <div>
                <h3 style={{ 
                  marginBottom: '20px', 
                  color: '#333',
                  fontSize: '22px',
                  fontWeight: '700',
                  borderBottom: '2px solid #667eea',
                  paddingBottom: '10px'
                }}>
                  ✨ {t('tasks')} ({selectedSession.tasks.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {selectedSession.tasks.map((task) => (
                    <div
                      key={task.id}
                      style={{
                        padding: '20px',
                        backgroundColor: task.is_completed ? '#d4edda' : '#fff',
                        borderRadius: '12px',
                        border: task.is_completed 
                          ? '3px solid #28a745' 
                          : '2px solid #e9ecef',
                        boxShadow: task.is_completed
                          ? '0 4px 15px rgba(40, 167, 69, 0.2)'
                          : '0 2px 8px rgba(0, 0, 0, 0.1)',
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '15px'
                      }}>
                        <div style={{
                          fontSize: '24px',
                          minWidth: '30px'
                        }}>
                          {task.is_completed ? '✅' : '⭕'}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ 
                            fontSize: '18px', 
                            fontWeight: '700', 
                            color: '#333',
                            marginBottom: '8px',
                            textDecoration: task.is_completed ? 'line-through' : 'none',
                            opacity: task.is_completed ? 0.7 : 1
                          }}>
                            {task.title}
                          </div>
                          <div style={{ 
                            fontSize: '15px', 
                            color: '#666',
                            lineHeight: '1.6',
                            marginBottom: '10px'
                          }}>
                            {task.description}
                          </div>
                          {task.category && (
                            <div style={{
                              display: 'inline-block',
                              padding: '4px 12px',
                              backgroundColor: '#667eea',
                              color: '#fff',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: '600',
                              marginTop: '8px'
                            }}>
                              {task.category}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
                </div>
              </>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '400px',
                color: '#999',
                fontSize: '18px',
                fontWeight: '600',
              }}>
                <div style={{ fontSize: '64px', marginBottom: '20px' }}>👈</div>
                <div>请从左侧选择一个对话查看详情</div>
                <div style={{ fontSize: '14px', marginTop: '10px', opacity: 0.7 }}>
                  Select a session from the left to view details
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

