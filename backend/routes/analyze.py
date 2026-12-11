
import logging

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel

from services.groq_service import ask_groq
from services.pdf_service import extract_resume_text
from utils.json_parser import safe_json_parse

logger = logging.getLogger(__name__)

class AnalyzeResponse(BaseModel):
    score: int
    match_percent: int
    skill_gaps: list[str]
    ats_tips: list[str]
    suggestions: list[str]


router = APIRouter()


def get_ai_report(resume, jd):
    prompt = f"""
You are a professional ATS and Resume Evaluator.

Evaluate the resume against the job description.

Return ONLY valid JSON in this exact structure:

{{
  "score": 75,
  "skill_gaps": ["Missing skill"],
  "ats_tips": ["Improve keyword usage"],
  "suggestions": ["Add relevant project experience"]
}}

Rules:
- score must be an integer between 0 and 100.
- All three list fields must be JSON arrays of strings.
- Do not include Markdown or code fences.

Resume:
{resume}

Job Description:
{jd}
"""
    return ask_groq(prompt)


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_resume(
    file: UploadFile = File(...),
    job_desc: str = ""
):
    try:
        if not job_desc.strip():
            raise HTTPException(
                status_code=400,
                detail="Job description cannot be empty."
            )

        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Please upload a PDF resume."
            )

        resume_text = extract_resume_text(file)

        if not resume_text or not resume_text.strip():
            raise HTTPException(
                status_code=400,
                detail="Could not extract text from this PDF. Please upload a readable PDF."
            )

        report_json = get_ai_report(resume_text, job_desc)
        parsed = safe_json_parse(report_json)

        if not isinstance(parsed, dict):
            raise ValueError("AI response is not a JSON object")

        score = int(parsed["score"])

        if not 0 <= score <= 100:
            raise ValueError("AI returned an invalid score")

        required_lists = [
            "skill_gaps",
            "ats_tips",
            "suggestions"
        ]

        for field in required_lists:
            if not isinstance(parsed.get(field), list):
                raise ValueError(f"Invalid or missing AI response field: {field}")

            parsed[field] = [
                str(item) for item in parsed[field]
                if item is not None
            ]

        return {
            "score": score,
            "match_percent": score,
            "skill_gaps": parsed["skill_gaps"],
            "ats_tips": parsed["ats_tips"],
            "suggestions": parsed["suggestions"]
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("RESUME ANALYSIS FAILED")
        raise HTTPException(
            status_code=500,
            detail="Resume analysis failed. Check backend logs for the exact error."
        )
