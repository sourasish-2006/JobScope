import requests
from sqlalchemy.orm import Session
from database import SessionLocal, engine
import models

def fetch_and_seed_jobs():
    print("Fetching real jobs from Arbeitnow API...")
    url = "https://www.arbeitnow.com/api/job-board-api"
    response = requests.get(url)
    
    if response.status_code != 200:
        print("Failed to fetch jobs from API.")
        return
        
    data = response.json()
    jobs_data = data.get("data", [])
    
    db: Session = SessionLocal()
    
    # Optional: Clear existing dummy data first (uncomment if you want a totally fresh start)
    # db.query(models.Job).delete()
    # db.query(models.Company).delete()
    # db.commit()
    
    companies_dict = {}
    
    print(f"Found {len(jobs_data)} jobs. Inserting into database...")
    
    for item in jobs_data[:50]:  # Limit to 50 jobs so we don't overwhelm the local DB
        company_name = item.get("company_name")
        
        # Create company if it doesn't exist
        if company_name not in companies_dict:
            company = db.query(models.Company).filter(models.Company.company_name == company_name).first()
            if not company:
                company = models.Company(
                    company_name=company_name,
                    industry="Technology", # Defaulting
                    website=item.get("url")
                )
                db.add(company)
                db.commit()
                db.refresh(company)
            companies_dict[company_name] = company
            
        company = companies_dict[company_name]
        
        # Parse job details
        location = item.get("location", "Remote")
        if not location:
            location = "Remote"
            
        tags = item.get("tags", [])
        
        # Check if job already exists (simple deduplication by title and company)
        existing_job = db.query(models.Job).filter(
            models.Job.title == item.get("title"),
            models.Job.company_id == company.company_id
        ).first()
        
        if not existing_job:
            job = models.Job(
                title=item.get("title"),
                company_id=company.company_id,
                location=location,
                description=item.get("description", "")[:500] + "...", # truncate description
                job_type="Full Time",
                work_mode="Remote" if item.get("remote") else "On-site",
                skills=tags[:3] if tags else ["Software"],
                source="Arbeitnow",
                source_url=item.get("url")
            )
            db.add(job)
            
    db.commit()
    print("Database seeded with real job data successfully!")

if __name__ == "__main__":
    fetch_and_seed_jobs()
