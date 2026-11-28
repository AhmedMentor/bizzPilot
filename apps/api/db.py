from pymongo import AsyncMongoClient
from config import settings

client = AsyncMongoClient(settings.mongodb_url)
db = client[settings.db_name]