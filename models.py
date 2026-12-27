from sqlalchemy import Column, Integer, String, Numeric, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class Company(Base):
    __tablename__ = "companies"

    company_id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(150), nullable=False)
    industry = Column(String(100))
    website = Column(String(255))
    logo_url = Column(Text)
    created_at = Column(DateTime, server_default=func.now())

    jobs = relationship("Job", back_populates="company")

class Job(Base):
    __tablename__ = "jobs"

    job_id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.company_id", ondelete="CASCADE"))
    title = Column(String(200), nullable=False)
    description = Column(Text)
    location = Column(String(150))
    salary_min = Column(Numeric(12, 2))
    salary_max = Column(Numeric(12, 2))
    experience_min = Column(Integer, default=0)
    experience_max = Column(Integer)
    job_type = Column(String(50))
    work_mode = Column(String(50))
    skills = Column(ARRAY(String), default=[])
    source = Column(String(100))
    source_url = Column(Text)
    posted_at = Column(DateTime, server_default=func.now())
    created_at = Column(DateTime, server_default=func.now())

    company = relationship("Company", back_populates="jobs")
