from database import SessionLocal
import models
import traceback

try:
    db = SessionLocal()
    jobs = db.query(models.Job).all()
    print("Connection successful! Jobs found:", len(jobs))
except Exception as e:
    print("Database connection failed!")
    print(traceback.format_exc())
