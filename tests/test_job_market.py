from job_market_aggregator.aggregator import JobMarketAggregator


def test_filter_jobs_by_role_and_location():
    jobs = [
        {
            "title": "Data Scientist",
            "company": "Nexa AI",
            "location": "Remote",
            "salary": 150000,
            "employment_type": "Full-time",
            "skills": ["Python", "SQL"],
        },
        {
            "title": "Product Analyst",
            "company": "Northstar",
            "location": "New York",
            "salary": 130000,
            "employment_type": "Full-time",
            "skills": ["SQL", "Tableau"],
        },
        {
            "title": "Data Scientist",
            "company": "BluePeak",
            "location": "Chicago",
            "salary": 140000,
            "employment_type": "Contract",
            "skills": ["Python", "ML"],
        },
    ]

    aggregator = JobMarketAggregator(jobs)
    results = aggregator.filter_jobs(role="Data Scientist", location="Remote")

    assert len(results) == 1
    assert results[0]["company"] == "Nexa AI"
    assert results[0]["salary"] == 150000
