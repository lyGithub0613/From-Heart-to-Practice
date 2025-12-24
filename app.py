from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
import openai
from database import Database

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

PORT = int(os.getenv('PORT', 3001))

# Initialize database
db = Database()

# Initialize AI client (支持阿里千问/通义千问、Deepseek、OpenAI)
# 优先使用阿里千问（有免费额度：100万tokens，180天有效期）
# 阿里千问 API endpoint: https://dashscope.aliyuncs.com/compatible-mode/v1
def get_api_config():
    # 优先使用阿里千问
    if os.getenv('QWEN_API_KEY'):
        return {
            'api_key': os.getenv('QWEN_API_KEY'),
            'base_url': os.getenv('QWEN_BASE_URL', 'https://dashscope.aliyuncs.com/compatible-mode/v1'),
            'provider': 'qwen',
        }
    # 其次使用 Deepseek
    if os.getenv('DEEPSEEK_API_KEY'):
        return {
            'api_key': os.getenv('DEEPSEEK_API_KEY'),
            'base_url': os.getenv('DEEPSEEK_BASE_URL', 'https://api.deepseek.com'),
            'provider': 'deepseek',
        }
    # 最后使用 OpenAI
    if os.getenv('OPENAI_API_KEY'):
        return {
            'api_key': os.getenv('OPENAI_API_KEY'),
            'base_url': None,  # OpenAI uses default baseURL
            'provider': 'openai',
        }
    return None

api_config = get_api_config()
if not api_config:
    print('⚠️  WARNING: No API key found! Please set QWEN_API_KEY, DEEPSEEK_API_KEY, or OPENAI_API_KEY')

# Initialize OpenAI client
openai_client = None
if api_config:
    # Build client kwargs - only include supported parameters
    client_kwargs = {
        'api_key': api_config['api_key'],
    }
    
    # Only add base_url if it's explicitly set (not None)
    if api_config.get('base_url'):
        client_kwargs['base_url'] = api_config['base_url']
    
    # Create a custom http_client to prevent proxies compatibility issues
    # The OpenAI library may try to pass 'proxies' to httpx.Client which causes errors
    # By providing our own http_client, we bypass this issue
    try:
        import httpx
        # Create httpx client with explicit configuration, no proxies
        # This prevents the OpenAI library from trying to configure proxies
        http_client = httpx.Client(
            timeout=30.0,
            # Explicitly don't pass proxies parameter
        )
        client_kwargs['http_client'] = http_client
    except ImportError:
        # If httpx is not available, OpenAI will handle it
        pass
    except Exception as e:
        print(f'⚠️  Warning: Could not create custom http_client: {e}')
        # Continue without custom http_client - OpenAI will create its own
    
    # Initialize OpenAI client
    # If proxies error still occurs, it means OpenAI library is trying to reconfigure
    # the http_client, which we've already created without proxies
    try:
        openai_client = openai.OpenAI(**client_kwargs)
    except TypeError as e:
        if 'proxies' in str(e):
            # If error persists, try without custom http_client
            print('⚠️  Retrying without custom http_client...')
            if 'http_client' in client_kwargs:
                del client_kwargs['http_client']
            openai_client = openai.OpenAI(**client_kwargs)
        else:
            raise

# Health check endpoint
@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'Server is running'})

# Provider info endpoint - returns which AI provider is configured
@app.route('/api/provider-info', methods=['GET'])
def provider_info():
    if not api_config:
        return jsonify({
            'provider': 'none',
            'configured': False,
            'message': 'No API key configured',
        })

    provider_info = {
        'provider': api_config['provider'],
        'configured': True,
        'baseURL': api_config['base_url'] or 'default',
    }

    # Add provider-specific information
    if api_config['provider'] == 'qwen':
        provider_info['name'] = 'TongYiqianwen (通义千问)'
        provider_info['service'] = 'Dashscope (Alibaba Cloud)'
        provider_info['model'] = os.getenv('QWEN_MODEL', 'qwen-turbo')
    elif api_config['provider'] == 'deepseek':
        provider_info['name'] = 'Deepseek'
        provider_info['model'] = os.getenv('DEEPSEEK_MODEL', 'deepseek-chat')
    elif api_config['provider'] == 'openai':
        provider_info['name'] = 'OpenAI'
        provider_info['model'] = os.getenv('OPENAI_MODEL', 'gpt-3.5-turbo')

    return jsonify(provider_info)

# Deep Dialogue API endpoint
@app.route('/api/deep-dialogue', methods=['POST'])
def deep_dialogue():
    try:
        data = request.get_json()
        emotion = data.get('emotion')
        spoken_text = data.get('spokenText')
        dialogue_history = data.get('dialogueHistory', [])
        step = data.get('step')

        # Validate input
        if not emotion:
            return jsonify({'error': 'Emotion is required'}), 400

        # Validate step - must be a positive integer (supports unlimited questions)
        if not step or not isinstance(step, int) or step < 1:
            return jsonify({
                'error': f'Invalid step. Must be a positive integer (got: {step}). The dialogue supports unlimited questions.'
            }), 400

        # Log step number for debugging (supports unlimited questions)
        print(f'📝 Generating question #{step} for emotion: {emotion}')

        # Check if API client is initialized
        if not openai_client:
            return jsonify({
                'error': 'AI API not configured. Please set QWEN_API_KEY, DEEPSEEK_API_KEY, or OPENAI_API_KEY in .env file'
            }), 500

        # Build context from dialogue history
        context_prompt = ''
        if dialogue_history and len(dialogue_history) > 0:
            context_prompt = '\n\nPrevious conversation:\n'
            for index, item in enumerate(dialogue_history):
                context_prompt += f"Q{index + 1}: {item.get('question', '')}\nA{index + 1}: {item.get('answer', '')}\n\n"

        # Build the prompt based on step
        # Now supports any step number for continuous dialogue
        if step == 1:
            # First question: explore the triggering moment
            system_prompt = """You are a compassionate and insightful AI therapist helping someone explore their emotions. 
Your role is to ask thoughtful, open-ended questions that help the person understand the root causes of their feelings.
Be empathetic, non-judgmental, and focus on helping them gain self-awareness."""

            emotion_context = f'The person mentioned feeling {emotion}. They also said: "{spoken_text}".' if spoken_text \
                else f'The person mentioned feeling {emotion}.'

            user_prompt = f"""{emotion_context}

Please generate a thoughtful, empathetic question (in English) that helps explore what specific moment or situation today most strongly triggered this {emotion} feeling. 
The question should be:
- Warm and supportive
- Open-ended (not yes/no)
- Focused on understanding the root cause
- Maximum 2 sentences

Just return the question text, nothing else."""
        else:
            # Subsequent questions: continue exploring based on conversation history
            # This supports unlimited questions - the dialogue continues until user clicks finish
            system_prompt = """You are a compassionate and insightful AI therapist helping someone explore their emotions deeply through a continuous dialogue. 
Your role is to ask thoughtful, open-ended follow-up questions that help the person gain deeper self-awareness.
Be empathetic, non-judgmental, and build naturally on the previous conversation.
Each question should feel like a natural continuation of the dialogue, showing that you've been listening and understanding their responses."""

            question_number = step
            has_history = dialogue_history and len(dialogue_history) > 0
            
            # Build a more detailed context from the conversation history
            detailed_context = ''
            if has_history:
                detailed_context = '\n\nHere is what has been discussed so far:\n'
                for index, item in enumerate(dialogue_history):
                    detailed_context += f"Question {index + 1}: {item.get('question', '')}\n"
                    detailed_context += f"Their Answer: {item.get('answer', '')}\n\n"
                detailed_context += 'Based on their responses above, generate a follow-up question that:\n'
                detailed_context += '- References or builds on something specific they mentioned\n'
                detailed_context += '- Goes deeper into an area they touched on\n'
                detailed_context += '- Explores a new angle related to their feelings\n'
            
            user_prompt = f"""The person has been exploring their {emotion} feeling through a therapeutic dialogue.{context_prompt}{detailed_context}

This is question #{question_number} in the conversation. Please generate a thoughtful, empathetic follow-up question (in English) that:
- Builds naturally on what they've shared so far
- Goes deeper into understanding their feelings, needs, or situation
- Is warm and supportive
- Is open-ended (not yes/no)
- Helps them gain new insights or perspectives
- Maximum 2 sentences
{'- Shows you\'ve been listening by referencing or building on their previous answers' if has_history else ''}

Just return the question text, nothing else."""

        # Determine model based on provider
        if api_config['provider'] == 'qwen':
            # 阿里千问模型
            model_name = os.getenv('QWEN_MODEL', 'qwen-turbo')  # qwen-turbo, qwen-plus, qwen-max, qwen-long
        elif api_config['provider'] == 'deepseek':
            model_name = os.getenv('DEEPSEEK_MODEL', 'deepseek-chat')
        else:
            model_name = os.getenv('OPENAI_MODEL', 'gpt-3.5-turbo')

        # Call AI API (OpenAI-compatible format)
        completion = openai_client.chat.completions.create(
            model=model_name,
            messages=[
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_prompt},
            ],
            temperature=0.7,
            max_tokens=150,
        )

        question = completion.choices[0].message.content.strip() if completion.choices[0].message.content else ''

        if not question:
            raise Exception('No question generated from AI')

        return jsonify({'question': question})
    except openai.APIError as error:
        print(f'Error in /api/deep-dialogue: {error}')
        provider_name = '阿里千问' if api_config and api_config['provider'] == 'qwen' else \
                       'Deepseek' if api_config and api_config['provider'] == 'deepseek' else 'OpenAI'
        return jsonify({
            'error': f'{provider_name} API Error: {error.message}'
        }), error.status_code if hasattr(error, 'status_code') else 500
    except Exception as error:
        print(f'Error in /api/deep-dialogue: {error}')
        return jsonify({
            'error': str(error) if error.message else 'Internal server error'
        }), 500

# Create a new dialogue session
@app.route('/api/sessions', methods=['POST'])
def create_session():
    try:
        data = request.get_json()
        emotion = data.get('emotion')
        spoken_text = data.get('spokenText')
        
        if not emotion:
            return jsonify({'error': 'Emotion is required'}), 400
        
        session_id = db.create_session(emotion, spoken_text)
        return jsonify({
            'id': session_id,
            'emotion': emotion,
            'spokenText': spoken_text,
            'message': 'Session created successfully'
        }), 201
    except Exception as error:
        print(f'Error in /api/sessions: {error}')
        return jsonify({'error': str(error)}), 500

# Get all sessions
@app.route('/api/sessions', methods=['GET'])
def get_all_sessions():
    try:
        limit = request.args.get('limit', 50, type=int)
        offset = request.args.get('offset', 0, type=int)
        sessions = db.get_all_sessions(limit=limit, offset=offset)
        return jsonify(sessions), 200
    except Exception as error:
        print(f'Error in /api/sessions GET: {error}')
        return jsonify({'error': str(error)}), 500

# Get session by ID
@app.route('/api/sessions/<int:session_id>', methods=['GET'])
def get_session_by_id(session_id):
    try:
        session = db.get_session_by_id(session_id)
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        return jsonify(session), 200
    except Exception as error:
        print(f'Error in /api/sessions/{session_id}: {error}')
        return jsonify({'error': str(error)}), 500

# Add Q&A pair to a session
@app.route('/api/sessions/<int:session_id>/qa', methods=['POST'])
def add_qa(session_id):
    try:
        data = request.get_json()
        question_number = data.get('questionNumber')
        question = data.get('question')
        answer = data.get('answer')
        
        if not all([question_number, question, answer]):
            return jsonify({'error': 'questionNumber, question, and answer are required'}), 400
        
        db.add_qa(session_id, question_number, question, answer)
        return jsonify({'message': 'Q&A pair added successfully'}), 201
    except Exception as error:
        print(f'Error in /api/sessions/{session_id}/qa: {error}')
        return jsonify({'error': str(error)}), 500

# Save ETB summary
@app.route('/api/sessions/<int:session_id>/etb', methods=['POST'])
def save_etb_summary(session_id):
    try:
        data = request.get_json()
        emotion = data.get('emotion')
        thought = data.get('thought')
        behavior = data.get('behavior')
        
        if not all([emotion, thought, behavior]):
            return jsonify({'error': 'emotion, thought, and behavior are required'}), 400
        
        db.save_etb_summary(session_id, emotion, thought, behavior)
        return jsonify({'message': 'ETB summary saved successfully'}), 201
    except Exception as error:
        print(f'Error in /api/sessions/{session_id}/etb: {error}')
        return jsonify({'error': str(error)}), 500

# Save micro-tasks
@app.route('/api/sessions/<int:session_id>/tasks', methods=['POST'])
def save_micro_tasks(session_id):
    try:
        data = request.get_json()
        tasks = data.get('tasks', [])
        
        if not tasks or not isinstance(tasks, list):
            return jsonify({'error': 'tasks array is required'}), 400
        
        db.save_micro_tasks(session_id, tasks)
        return jsonify({'message': 'Micro-tasks saved successfully'}), 201
    except Exception as error:
        print(f'Error in /api/sessions/{session_id}/tasks: {error}')
        return jsonify({'error': str(error)}), 500

# Generate micro-tasks based on session and historical data
@app.route('/api/sessions/<int:session_id>/tasks/generate', methods=['POST'])
def generate_micro_tasks(session_id):
    try:
        # Get current session with ETB summary
        session = db.get_session_by_id(session_id)
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        
        # Get user's historical sessions for mental energy analysis
        all_sessions = db.get_all_sessions(limit=10, offset=0)
        
        # Get statistics for context
        stats = db.get_statistics()
        
        # Prepare context for AI
        emotion = session.get('emotion', '')
        etb_summary = session.get('etbSummary')
        dialogue_history = session.get('qaPairs', [])
        
        # Build context from historical data
        historical_context = ''
        if all_sessions:
            recent_emotions = [s.get('emotion') for s in all_sessions[:5]]
            historical_context = f"Recent emotions explored: {', '.join(recent_emotions)}. "
        
        # Generate micro-tasks using AI
        if not openai_client:
            return jsonify({'error': 'AI API not configured'}), 500
        
        # Determine model based on provider
        if api_config['provider'] == 'qwen':
            model_name = os.getenv('QWEN_MODEL', 'qwen-turbo')
        elif api_config['provider'] == 'deepseek':
            model_name = os.getenv('DEEPSEEK_MODEL', 'deepseek-chat')
        else:
            model_name = os.getenv('OPENAI_MODEL', 'gpt-3.5-turbo')
        
        # Build prompt for micro-task generation
        thought_text = etb_summary.get('thought', '') if etb_summary else ''
        behavior_text = etb_summary.get('behavior', '') if etb_summary else ''
        
        dialogue_context = ''
        if dialogue_history:
            recent_qa = dialogue_history[-3:]  # Last 3 Q&A pairs
            dialogue_context = '\n\nRecent dialogue:\n'
            for qa in recent_qa:
                dialogue_context += f"Q: {qa.get('question', '')}\nA: {qa.get('answer', '')}\n"
        
        system_prompt = """You are a compassionate AI assistant helping someone with their emotional well-being.
Your role is to suggest 1-3 small, psychologically-friendly micro-tasks that are:
- Easy to accomplish (5-15 minutes)
- Gentle and supportive (not overwhelming)
- Relevant to their current emotional state and insights
- Actionable and concrete
- Designed to help them feel better or gain clarity

Format your response as a JSON array with objects containing: title, description, category (optional).
Example: [{"title": "Take 5 deep breaths", "description": "Find a quiet space and take 5 slow, deep breaths to help calm your mind", "category": "self-care"}, ...]"""

        user_prompt = f"""Based on the following information, suggest 1-3 psychologically-friendly micro-tasks:

Current Emotion: {emotion}
{historical_context}
Thought: {thought_text}
Behavior: {behavior_text}{dialogue_context}

Consider their mental energy level based on the dialogue depth and emotional state. Suggest tasks that are:
- Appropriate for their current energy level
- Supportive and non-demanding
- Helpful for processing their feelings
- Easy to start and complete

Return ONLY a valid JSON array, no other text."""

        # Call AI API
        completion = openai_client.chat.completions.create(
            model=model_name,
            messages=[
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_prompt},
            ],
            temperature=0.7,
            max_tokens=300,
        )

        response_text = completion.choices[0].message.content.strip()
        
        # Parse JSON response
        import json
        try:
            # Remove markdown code blocks if present
            if response_text.startswith('```'):
                response_text = response_text.split('```')[1]
                if response_text.startswith('json'):
                    response_text = response_text[4:]
            response_text = response_text.strip()
            tasks = json.loads(response_text)
            
            # Validate and limit to 1-3 tasks
            if not isinstance(tasks, list):
                tasks = [tasks]
            tasks = tasks[:3]  # Limit to 3 tasks
            
            # Ensure each task has required fields
            validated_tasks = []
            for task in tasks:
                if isinstance(task, dict) and task.get('title'):
                    validated_tasks.append({
                        'title': task.get('title', ''),
                        'description': task.get('description', ''),
                        'category': task.get('category', 'wellness')
                    })
            
            if not validated_tasks:
                # Fallback tasks if AI fails
                validated_tasks = [
                    {
                        'title': 'Take 5 deep breaths',
                        'description': 'Find a quiet moment to take 5 slow, deep breaths to help center yourself',
                        'category': 'self-care'
                    }
                ]
            
            # Save tasks to database
            db.save_micro_tasks(session_id, validated_tasks)
            
            # Fetch saved tasks with their IDs from database
            session = db.get_session_by_id(session_id)
            saved_tasks = session.get('tasks', []) if session else validated_tasks
            
            return jsonify({'tasks': saved_tasks}), 200
            
        except json.JSONDecodeError as e:
            print(f'Error parsing AI response: {e}')
            print(f'Response was: {response_text}')
            # Fallback tasks
            fallback_tasks = [
                {
                    'title': 'Take 5 deep breaths',
                    'description': 'Find a quiet moment to take 5 slow, deep breaths to help center yourself',
                    'category': 'self-care'
                }
            ]
            db.save_micro_tasks(session_id, fallback_tasks)
            return jsonify({'tasks': fallback_tasks}), 200
            
    except Exception as error:
        print(f'Error in /api/sessions/{session_id}/tasks/generate: {error}')
        return jsonify({'error': str(error)}), 500

# Mark micro-task as completed
@app.route('/api/sessions/<int:session_id>/tasks/<task_id>/complete', methods=['PUT'])
def complete_micro_task(session_id, task_id):
    try:
        success = db.complete_micro_task(task_id, session_id)
        if not success:
            return jsonify({'error': 'Task not found'}), 404
        return jsonify({'message': 'Task marked as completed'}), 200
    except Exception as error:
        print(f'Error in /api/sessions/{session_id}/tasks/{task_id}/complete: {error}')
        return jsonify({'error': str(error)}), 500

# Get statistics
@app.route('/api/statistics', methods=['GET'])
def get_statistics():
    try:
        stats = db.get_statistics()
        return jsonify(stats), 200
    except Exception as error:
        print(f'Error in /api/statistics: {error}')
        return jsonify({'error': str(error)}), 500

# Start server
if __name__ == '__main__':
    print(f'🚀 Server running on http://localhost:{PORT}')
    print(f'📡 Deep Dialogue API: http://localhost:{PORT}/api/deep-dialogue')
    
    if api_config:
        provider_name = '阿里千问 (通义千问)' if api_config['provider'] == 'qwen' else \
                       'Deepseek' if api_config['provider'] == 'deepseek' else 'OpenAI'
        print(f'🤖 Using {provider_name} API')
        print(f'   Base URL: {api_config["base_url"] or "https://api.openai.com/v1"}')
        
        if api_config['provider'] == 'qwen':
            print('   💰 免费额度: 100万tokens (180天有效期)')
            print('   📝 获取API Key: https://dashscope.console.aliyun.com/apiKey')
    else:
        print('⚠️  WARNING: No API key configured!')
        print('   Please set one of the following in .env:')
        print('   - QWEN_API_KEY (推荐，有免费额度)')
        print('   - DEEPSEEK_API_KEY')
        print('   - OPENAI_API_KEY')
    
    app.run(host='0.0.0.0', port=PORT, debug=True)

