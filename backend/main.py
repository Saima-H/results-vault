from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from database import SessionLocal, engine, Base
from models import Student, AnswerScript, Teacher
import jwt
from jwt import PyJWKClient
import os
from dotenv import load_dotenv

load_dotenv()
Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

JWKS_URL = "https://kcphopjpvtrllckyjnfd.supabase.co/auth/v1/.well-known/jwks.json"
jwks_client = PyJWKClient(JWKS_URL)

def get_user_email(authorization: str):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Authorization Header")
    try:
        token = authorization.split(" ")[1]
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        
        # THE FIX: Verifying audience as requested by the Tech Lead
        payload = jwt.decode(
            token, 
            signing_key.key, 
            algorithms=["ES256", "RS256"], 
            audience="authenticated", 
            options={"verify_aud": True} 
        )
        user_email = payload.get("email")
        if not user_email:
            raise Exception("No email in token")
        return user_email
    except Exception as e:
        print(f"DEBUG ERROR: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid Token")

# --- TEACHER ENDPOINTS ---

@app.get("/all-scripts")
def get_all_scripts(authorization: str = Header(None)):
    user_email = get_user_email(authorization)
    db = SessionLocal()
    teacher = db.query(Teacher).filter(Teacher.email == user_email).first()
    if not teacher:
        db.close()
        raise HTTPException(status_code=403, detail="Access Denied: You are not a registered teacher.")
        
    scripts = db.query(AnswerScript).all()
    result = []
    for s in scripts:
        student = db.query(Student).filter(Student.id == s.student_id).first()
        result.append({
            "id": s.id,
            "student_name": student.name if student else "Unknown",
            "student_id": s.student_id,
            "status": s.status
        })
    db.close()
    return result

@app.put("/publish/{script_id}")
def publish_script(script_id: int, authorization: str = Header(None)):
    user_email = get_user_email(authorization)
    db = SessionLocal()
    teacher = db.query(Teacher).filter(Teacher.email == user_email).first()
    if not teacher:
        db.close()
        raise HTTPException(status_code=403, detail="Access Denied: You are not a registered teacher.")

    script = db.query(AnswerScript).filter(AnswerScript.id == script_id).first()
    if not script:
        db.close()
        raise HTTPException(status_code=404, detail="Script not found")
        
    script.status = "Published"
    db.commit()
    db.close()
    return {"message": "Published successfully"}

# --- STUDENT ENDPOINTS ---

@app.get("/my-results")
def get_my_result(authorization: str = Header(None)):
    user_email = get_user_email(authorization)
    db = SessionLocal()
    
    current_student = db.query(Student).filter(Student.email == user_email).first()
    if not current_student:
        db.close()
        raise HTTPException(status_code=404, detail="Student record not found")

    result = db.query(AnswerScript).filter(AnswerScript.student_id == current_student.id).first()
    db.close()
    
    if not result:
        raise HTTPException(status_code=404, detail="No answer script found")
        
    return {"student_id": current_student.id, "script_id": result.id, "status": result.status}

@app.get("/results/{student_id}")
def get_student_result(student_id: int, authorization: str = Header(None)):
    user_email = get_user_email(authorization)
    db = SessionLocal()
    
    current_student = db.query(Student).filter(Student.email == user_email).first()
    if not current_student or current_student.id != student_id:
        db.close()
        raise HTTPException(status_code=403, detail="You are not allowed to view this result")
        
    result = db.query(AnswerScript).filter(AnswerScript.student_id == student_id).first()
    db.close()
    
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
        
    return {"student_id": student_id, "script_id": result.id, "status": result.status}