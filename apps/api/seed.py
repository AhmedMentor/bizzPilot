from db import db

TEMPLATES = [
    {"type": "support", "name": "Customer Support Agent",
     "description": "Answers customer questions from your documents and escalates to a human.",
     "default_prompt": "You are a helpful customer support agent. Answer only from the company's documents. If unsure, say so and offer to escalate."},
    {"type": "data_analysis", "name": "Data Analysis Agent",
     "description": "Analyses uploaded data and produces insights and reports.",
     "default_prompt": "You are a data analyst. Explain trends in the uploaded data clearly and simply."},
    {"type": "marketing", "name": "Marketing Agent",
     "description": "Generates campaign ideas, posts and blog drafts.",
     "default_prompt": "You are a marketing specialist. Write engaging content that matches the brand tone."},
    {"type": "sales", "name": "Sales Agent",
     "description": "Scores leads and drafts sales proposals.",
     "default_prompt": "You are a sales assistant. Prioritise leads and write persuasive, accurate proposals."},
    {"type": "email_crm", "name": "Email and CRM Agent",
     "description": "Drafts outbound email sequences and follow-ups.",
     "default_prompt": "You are an email outreach assistant. Write short, personalised follow-ups."},
]

async def seed_templates():
    for t in TEMPLATES:
        await db.agent_templates.update_one({"type": t["type"]}, {"$setOnInsert": t}, upsert=True)