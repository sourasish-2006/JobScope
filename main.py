from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from typing import List

import models
from database import engine, get_db

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="JobScope API")

# Allow the frontend to connect (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Change this to your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to the JobScope API!"}

@app.get("/api/jobs")
def get_jobs(skip: int = 0, limit: int = 20, db: Session = Depends(get_db)):
    jobs = db.query(models.Job).options(joinedload(models.Job.company)).offset(skip).limit(limit).all()
    
    result = []
    for job in jobs:
        result.append({
            "job_id": job.job_id,
            "title": job.title,
            "location": job.location,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "experience_min": job.experience_min,
            "experience_max": job.experience_max,
            "job_type": job.job_type,
            "work_mode": job.work_mode,
            "skills": job.skills,
            "source": job.source,
            "source_url": job.source_url,
            "company": {
                "company_name": job.company.company_name if job.company else None
            }
        })
    return result

# Dummy seed endpoint removed. Real jobs are now fetched via fetch_real_jobs.py

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
