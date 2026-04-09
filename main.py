from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import asyncio

app = FastAPI(title="Nexus Clinical Diagnostic Engine", version="2.0.0")

# Enable CORS for local frontend execution
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PatientData(BaseModel):
    demographics: str = ""
    symptoms: str = ""
    history: str = ""
    labs: str = ""
    structured_history: List[str] = []
    imaging_data: str = ""

@app.get("/")
def read_root():
    return {"status": "Nexus Clinical Engine is Online"}

@app.post("/analyze")
async def analyze_patient(data: PatientData):
    # Simulate inference latency for the multimodal engine
    await asyncio.sleep(2.0)

    text_to_analyze = f"{data.demographics} {data.symptoms} {data.history} {data.labs} {' '.join(data.structured_history)}".lower()
    
    result = {
        "criticalAlerts": [],
        "diagnoses": [],
        "recommendations": []
    }

    # Scenario 3: Imaging - Pneumonia (Mock Image Trigger)
    if data.imaging_data == "image_present" or "cough" in text_to_analyze:
        is_high_risk = "copd" in text_to_analyze or "smoker" in text_to_analyze or "immunocompromised" in text_to_analyze
        
        reasoning = "Radiographic evidence reveals right lower lobe consolidation consistent with infectious etiology." 
        if is_high_risk:
            reasoning += " Patient possesses significant comorbidities extending risk profile."
            
        result["criticalAlerts"].append({
            "type": "Respiratory Alert",
            "description": "Evidence of significant lobar consolidation. Monitor oxygen saturation closely."
        })
        
        result["diagnoses"] = [
            {"name": "Community-Acquired Pneumonia (CAP)", "confidence": 92 if data.imaging_data else 75, "reasoning": reasoning},
            {"name": "Acute Exacerbation of COPD", "confidence": 68 if "copd" in text_to_analyze else 30, "reasoning": "Underlying chronic lung disease exacerbation."},
            {"name": "Pulmonary Edema", "confidence": 25, "reasoning": "Less likely given clinical presentation, but differential to consider in imaging."}
        ]
        
        result["recommendations"] = [
            "Initiate empiric antibiotics covering typical/atypical respiratory pathogens.",
            "Supplemental O2 to maintain saturations >92%.",
            "Sputum culture and gram stain prior to antibiotics if productive.",
            "Consider admission based on CURB-65 criteria."
        ]
        return result

    # Scenario 1: Acute Myocardial Infarction
    if "chest pain" in text_to_analyze or "troponin" in text_to_analyze or "diaphoresis" in text_to_analyze:
        result["criticalAlerts"].append({
            "type": "Cardiac Event Alert",
            "description": "Immediate risk of Acute Myocardial Infarction. Evaluate STAT for reperfusion therapy capability."
        })
        result["diagnoses"] = [
            {"name": "Acute Myocardial Infarction (STEMI/NSTEMI)", "confidence": 94, "reasoning": "Classic anginal symptoms with elevated cardiac biomarkers indicating myocardial necrosis."},
            {"name": "Unstable Angina", "confidence": 65, "reasoning": "Similar presentation but without early biomarker elevation. Requires active surveillance."},
            {"name": "Pulmonary Embolism", "confidence": 30, "reasoning": "Can present with sudden chest pain and shortness of breath."}
        ]
        result["recommendations"] = [
            "STAT 12-lead ECG to rule in/out STEMI.",
            "Administer Aspirin 324mg (chewed) unless contraindicated.",
            "Consult Cardiology immediately.",
            "Serial Troponin I every 3-6 hours."
        ]
        return result

    # Scenario 2: Sepsis
    if "fever" in text_to_analyze and ("confusion" in text_to_analyze or "hypotension" in text_to_analyze or "lactate" in text_to_analyze):
        result["criticalAlerts"].append({
            "type": "Sepsis Protocol",
            "description": "Patient meets SIRS criteria. High risk of severe sepsis/septic shock. Initiate 1-hour sepsis bundle."
        })
        result["diagnoses"] = [
            {"name": "Sepsis", "confidence": 88, "reasoning": "Fever, altered mental status, and abnormal hemodynamics point to systemic infection."},
            {"name": "Urinary Tract Infection", "confidence": 55, "reasoning": "Common source of sepsis in older demographics."}
        ]
        result["recommendations"] = [
            "Draw blood cultures STAT (before antibiotics).",
            "Administer broad-spectrum IV antibiotics.",
            "Administer 30 mL/kg crystalloid fluid for hypotension.",
            "Measure serum lactate."
        ]
        return result

    # Fallback / Generic Scenario
    if not text_to_analyze.strip() and not data.imaging_data:
        raise HTTPException(status_code=400, detail="Insufficient clinical data for analysis.")

    result["diagnoses"] = [
        {"name": "Further evaluation required", "confidence": 45, "reasoning": "Clinical data provided is non-specific. Needs more detailed history or symptom description."}
    ]
    result["recommendations"] = [
        "Obtain a more comprehensive History of Present Illness (HPI).",
        "Perform a complete physical examination.",
        "Consider basic labs (CBC, BMP) if not already drawn."
    ]

    return result
