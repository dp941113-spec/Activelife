import os
import re
import json
import requests


def call_openrouter(messages, max_tokens=200):
    """
    Sends HTTP POST request to OpenRouter with the messages array.
    """
    url = "https://openrouter.ai/api/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {os.environ.get('OPENROUTER_API_KEY')}",
        "Content-Type": "application/json"
    }

    payload = {
        "model": "openai/gpt-3.5-turbo",
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": 0.7
    }

    response = requests.post(url, headers=headers, json=payload)

    if response.status_code == 200:
        return response.json()['choices'][0]['message']['content']
    else:
        raise Exception(f"OpenRouter API Error: {response.text}")


def parse_json_from_response(raw_text):
    """
    Robustly extract and parse JSON from an AI response.
    Tries direct parse, then code-block extraction, then brute-force brace match.
    """
    if not raw_text:
        return None

    # 1. Direct parse
    try:
        return json.loads(raw_text.strip())
    except Exception:
        pass

    # 2. Extract from ```json ... ``` or ``` ... ``` blocks
    code_block = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', raw_text)
    if code_block:
        try:
            return json.loads(code_block.group(1).strip())
        except Exception:
            pass

    # 3. Extract outermost { ... }
    brace_match = re.search(r'(\{[\s\S]*\})', raw_text)
    if brace_match:
        try:
            return json.loads(brace_match.group(1))
        except Exception:
            pass

    return None


def json_plan_to_markdown(plan_data):
    """
    Convert structured workout JSON plan into Markdown for display in WorkoutPlanPage.
    """
    lines = []

    explanation = plan_data.get("explanation", "")
    if explanation:
        lines.append(f"> {explanation}\n")

    for day_obj in plan_data.get("plan", []):
        focus = f" — {day_obj['focus']}" if day_obj.get("focus") else ""
        lines.append(f"## {day_obj['day']}{focus}\n")

        for ex in day_obj.get("exercises", []):
            rest_str = f" | Rest: {ex['rest']}" if ex.get("rest") else ""
            lines.append(
                f"- **{ex['name']}**: {ex['sets']} sets × {ex['reps']} reps{rest_str}"
            )

        lines.append("")

    return "\n".join(lines)


def generate_diet_plan(user, medical_conditions, diet_preference='vegetarian', age=None, gender='male', activity_level=None, fitness_goal='General Fitness'):
    """
    Generates a daily Indian diet plan tailored to the user's BMI, gender, age, medical conditions, and fitness goal.
    """
    bmi = user.get('bmi', 'Not calculated yet')

    prompt = f"""You are a professional nutritionist. Generate a goal-specific Indian diet plan for this user:
- BMI: {bmi}
- Age: {age if age else 'Not specified'}
- Gender: {gender.capitalize()}
- Activity Level: {activity_level if activity_level else 'Not specified'}
- Medical Conditions: {medical_conditions}
- Fitness Goal: {fitness_goal}

STRICT RULES:
1. ALIGN WITH GOAL: 
   - Weight Loss -> Calorie deficit, high fiber.
   - Muscle Gain -> High protein, calorie surplus.
   - Endurance -> Balanced carbs + protein.
   - Strength -> High protein, moderate carbs.
   - Flexibility -> Nutrient-dense, anti-inflammatory foods.
   - General Fitness -> Balanced macros.
2. Use simple, affordable Indian-friendly foods (Poha, Dal, Roti, Paneer, Sabzi, Curd, etc.).
3. Include: Breakfast, Lunch, Dinner, and 1-2 Snacks.
4. Keep the entire response under 400 words.

Format in clean Markdown with clear headings."""

    messages = [
        {"role": "system", "content": "You are a senior nutrition AI assistant specializing in Indian diets and goal-based nutrition."},
        {"role": "user", "content": prompt}
    ]

    return call_openrouter(messages, max_tokens=1000)


def generate_workout_plan(user, goal, medical_conditions, age=None, gender='male', activity_level=None):
    """
    Generates a 7-day HOME workout plan.
    Returns a tuple: (markdown_string_for_display, structured_plan_dict_or_None)
    """
    bmi = user.get('bmi', 'Not calculated yet')

    # Goal-based logic mapping to inject into prompt
    goal_logic = ""
    if "Weight Loss" in goal:
        goal_logic = "High reps, cardio, HIIT, and fat burn focus."
    elif "Muscle Gain" in goal:
        goal_logic = "Progressive overload, strength + hypertrophy (8-12 reps)."
    elif "Strength" in goal:
        goal_logic = "Low reps, high intensity, longer rest focus."
    elif "General Fitness" in goal:
        goal_logic = "Balanced mix of cardio and strength."
    elif "Endurance" in goal:
        goal_logic = "Longer duration, stamina training, short rest."
    elif "Core Strength" in goal:
        goal_logic = "Abs-focused workouts and trunk stability."
    elif "Full Body Toning" in goal:
        goal_logic = "Light resistance + full body circuits."
    elif "Flexibility" in goal:
        goal_logic = "Stretching, yoga-based exercises, and mobility drills."
    elif "Beginner" in goal:
        goal_logic = "Easy, low impact exercises for building basic strength."
    elif "Athletic" in goal:
        goal_logic = "Explosive movements and agility drills."

    prompt = f"""You are a professional fitness coach. Generate a 7-day HOME WORKOUT CYCLE.
    
    User Details:
    - Goal: {goal} ({goal_logic})
    - Age: {age if age else 'Not specified'}
    - Gender: {gender.capitalize()}
    - Activity Level: {activity_level}
    - Medical Conditions: {medical_conditions}
    
    CRITICAL CONSTRAINTS:
    1. HOME WORKOUT ONLY: No machines. Only bodyweight, resistance bands, or dumbbells.
    2. Return ONLY a valid JSON object — no markdown, no backticks, no extra text before or after.
    3. Use EXACTLY this structure:
    {{
      "explanation": "2-3 sentence goal-specific explanation of why this 7-day routine works when followed for a month",
      "plan": [
        {{
          "day": "Day 1",
          "focus": "e.g. Upper Body Push",
          "exercises": [
            {{
              "name": "Push-ups",
              "sets": 3,
              "reps": "15",
              "rest": "45 sec"
            }}
          ]
        }}
      ]
    }}
    4. Include Day 1 through Day 7. 
    5. Each workout day should have 4-6 exercises.
    6. "reps" must always be a STRING (e.g. "15", "10-12", "60 sec" for timed).
    7. Do NOT include any markdown, backticks, or commentary — pure JSON only."""
    
    messages = [
        {"role": "system", "content": "You are a senior fitness AI coach. Always respond with pure JSON only — no markdown, no extra text."},
        {"role": "user", "content": prompt}
    ]
    
    raw_response = call_openrouter(messages, max_tokens=2000)
    
    # Parse the structured JSON
    parsed = parse_json_from_response(raw_response)
    
    if parsed and isinstance(parsed.get("plan"), list) and len(parsed["plan"]) > 0:
        # Build markdown for the 7-day CYCLE ONLY (as the user requested)
        markdown = json_plan_to_markdown(parsed)
        
        # EXPAND 7-DAY CYCLE TO 30 DAYS for the structured tracking data
        weekly_cycle = parsed["plan"]
        full_30_day_plan = []
        
        for i in range(30):
            day_in_cycle = weekly_cycle[i % len(weekly_cycle)]
            # Deep copy or just create a new dict to avoid reference issues
            new_day = {
                "day": f"Day {i + 1}",
                "focus": day_in_cycle.get("focus", ""),
                "exercises": day_in_cycle.get("exercises", [])
            }
            full_30_day_plan.append(new_day)
            
        parsed["plan"] = full_30_day_plan
        return markdown, parsed
    else:
        # Fallback: treat raw response as markdown, no structured plan
        return raw_response, None