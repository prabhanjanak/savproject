import { useState, useEffect } from "react";
import { useParams } from "wouter";
import logoUrl from "@assets/seh_sav_logo_1777703794142.jpg";
import ParticleBackground from "@/components/ParticleBackground";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, ChevronRight, ChevronLeft, CheckCircle2, AlertCircle } from "lucide-react";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

const SPECIALIZATIONS = [
  "Cornea",
  "Glaucoma",
  "IOL Fellowship",
  "Oculoplasty",
  "Pediatric Ophthalmology",
  "Phaco Refractive",
  "Medical Retina",
  "Vitreo Retina",
];

const CENTERS = [
  "Sankara Eye Hospital - Bangalore",
  "Sankara Eye Hospital - Shimoga",
  "Sankara Eye Hospital - Coimbatore",
  "Sankara Eye Hospital - Hyderabad",
  "Sankara Eye Hospital - Vizag",
  "Sankara Eye Hospital - Vellore",
  "Sankara Eye Hospital - Kolkata",
  "Sankara Eye Hospital - Nagpur",
];

const DIAGNOSTIC_SKILLS = [
  "Slit Lamp",
  "Fundus Exam +90D",
  "Indirect Ophthalmoscopy",
  "Applanation Tonometry",
  "Gonioscopy",
  "Pachymetry",
  "Corneal Topography",
  "Humphrey Visual Field",
  "OCT",
  "B-scan",
  "Fluorescein Angiography",
  "Visual Evoked Potential",
  "Electroretinography",
  "Ultrasound Biomicroscopy",
];

const SURGICAL_PROCEDURES = ["ECCE", "SICS", "PHACO", "Trabeculectomy", "Retina Lasers", "DCR"];

const STEPS = [
  "Fellowship & Referral",
  "Personal Details",
  "Education",
  "Clinical Skills",
  "Documents & References",
  "Declaration",
];

interface FormData {
  specialization: string;
  centerPreference: string;
  referralSource: string;
  referredByName: string;
  mediaSource: string;
  fullName: string;
  permanentAddress: string;
  mailingAddress: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  maritalStatus: string;
  spouseDetails: string;
  healthDeclaration: string;
  healthDetails: string;
  degree: string;
  medicalCollege: string;
  university: string;
  doQualification: boolean;
  doDetails: string;
  msMdQualification: boolean;
  msMdDetails: string;
  dnbQualification: boolean;
  dnbDetails: string;
  otherTraining: string;
  medicalCouncilNumber: string;
  diagnosticSkills: Record<string, string>;
  surgicalExperience: Record<string, { supervised: string; independent: string }>;
  totalSurgeries: string;
  publications: string;
  presentations: string;
  lor1Url: string;
  lor1RefName: string;
  lor1RefContact: string;
  lor1RefEmail: string;
  lor2Url: string;
  lor2RefName: string;
  lor2RefContact: string;
  lor2RefEmail: string;
  otherInformation: string;
  declarationAccepted: boolean;
  paymentUrl: string;
  photoUrl: string;
}

const initialData: FormData = {
  specialization: "", centerPreference: "", referralSource: "", referredByName: "", mediaSource: "",
  fullName: "", permanentAddress: "", mailingAddress: "", phone: "", email: "", dateOfBirth: "",
  maritalStatus: "", spouseDetails: "", healthDeclaration: "", healthDetails: "",
  degree: "", medicalCollege: "", university: "", doQualification: false, doDetails: "",
  msMdQualification: false, msMdDetails: "", dnbQualification: false, dnbDetails: "", otherTraining: "",
  medicalCouncilNumber: "",
  diagnosticSkills: Object.fromEntries(DIAGNOSTIC_SKILLS.map((s) => [s, ""])),
  surgicalExperience: Object.fromEntries(SURGICAL_PROCEDURES.map((p) => [p, { supervised: "", independent: "" }])),
  totalSurgeries: "", publications: "", presentations: "",
  lor1Url: "", lor1RefName: "", lor1RefContact: "", lor1RefEmail: "",
  lor2Url: "", lor2RefName: "", lor2RefContact: "", lor2RefEmail: "",
  otherInformation: "", declarationAccepted: false, paymentUrl: "", photoUrl: "",
};

function FieldRow({ label, required, children, hint }: { label: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  );
}

export default function ApplyPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [formMeta, setFormMeta] = useState<{ title: string; description: string | null; programName: string | null; deadline: string | null } | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [step, setStep] = useState(0);
  const [data, setData] = useState<FormData>(initialData);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = (field: keyof FormData, value: unknown) =>
    setData((d) => ({ ...d, [field]: value }));

  useEffect(() => {
    fetch(`${BASE_URL}/api/apply/${token}`)
      .then(async (r) => {
        if (!r.ok) {
          const err = await r.json().catch(() => ({ error: "Form not found" }));
          throw new Error(err.error ?? "Form not found");
        }
        return r.json();
      })
      .then((d) => { setFormMeta(d); setMetaLoading(false); })
      .catch((e) => { setMetaError(e.message); setMetaLoading(false); });
  }, [token]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const r = await fetch(`${BASE_URL}/api/apply/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: "Submission failed" }));
        throw new Error(err.error ?? "Submission failed");
      }
      setSubmitted(true);
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (metaLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0b1f3a] to-[#1a3a6b] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (metaError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0b1f3a] to-[#1a3a6b] flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center py-12 text-center gap-4">
            <AlertCircle className="h-12 w-12 text-red-500" />
            <h2 className="text-lg font-semibold">Form Unavailable</h2>
            <p className="text-muted-foreground text-sm">{metaError}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0b1f3a] to-[#1a3a6b] flex items-center justify-center p-4">
        <Card className="max-w-lg w-full">
          <CardContent className="flex flex-col items-center py-12 text-center gap-4">
            <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-9 w-9 text-green-600" />
            </div>
            <h2 className="text-xl font-bold">Application Submitted!</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              Thank you, <strong>{data.fullName}</strong>! Your application for the{" "}
              <strong>{data.specialization}</strong> fellowship has been received. The Sankara Academy of
              Vision team will review it and contact you at <strong>{data.email}</strong>.
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Please save this page for your reference.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#0b1f3a] to-[#1a3a6b]">
      <ParticleBackground count={65} color="255, 122, 0" connectionColor="255, 159, 67" maxDistance={135} />
      <div className="relative z-10 max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <img src={logoUrl} alt="SAV" className="h-16 w-auto rounded-xl bg-white p-2 shadow-lg" />
          <div className="text-white">
            <h1 className="text-xl font-bold leading-tight">Sankara Academy of Vision</h1>
            <p className="text-white/70 text-sm">Fellowship Programme Application</p>
          </div>
        </div>

        <Card className="shadow-2xl">
          <div className="bg-gradient-to-r from-[#ff7a00] to-[#ff9f43] px-6 py-4 rounded-t-xl">
            <h2 className="text-white font-bold text-lg">{formMeta?.title}</h2>
            {formMeta?.description && (
              <p className="text-white/80 text-sm mt-0.5">{formMeta.description}</p>
            )}
            {formMeta?.deadline && (
              <p className="text-white/70 text-xs mt-1">
                Deadline: {new Date(formMeta.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              </p>
            )}
          </div>

          {/* Step indicator */}
          <div className="px-6 pt-5 pb-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">
                Step {step + 1} of {STEPS.length}: <span className="text-foreground font-semibold">{STEPS[step]}</span>
              </span>
              <span className="text-xs text-muted-foreground">{Math.round(progress)}% complete</span>
            </div>
            <Progress value={progress} className="h-1.5" />
            <div className="flex gap-1 mt-2 flex-wrap">
              {STEPS.map((s, i) => (
                <span key={s} className={`text-[10px] px-2 py-0.5 rounded-full ${i === step ? "bg-primary text-primary-foreground font-medium" : i < step ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                  {i + 1}. {s}
                </span>
              ))}
            </div>
          </div>

          <CardContent className="px-6 pb-6 pt-4 space-y-5">
            {/* STEP 0: Fellowship & Referral */}
            {step === 0 && (
              <div className="space-y-5">
                <FieldRow label="Which fellowship are you applying for?" required>
                  <Select value={data.specialization} onValueChange={(v) => set("specialization", v)}>
                    <SelectTrigger><SelectValue placeholder="Select specialization" /></SelectTrigger>
                    <SelectContent>
                      {SPECIALIZATIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FieldRow>
                {data.specialization && (
                  <FieldRow label={`Preferred center for ${data.specialization}`} required>
                    <Select value={data.centerPreference} onValueChange={(v) => set("centerPreference", v)}>
                      <SelectTrigger><SelectValue placeholder="Select center" /></SelectTrigger>
                      <SelectContent>
                        {CENTERS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FieldRow>
                )}
                <FieldRow label="Where did you hear about this Fellowship?">
                  <RadioGroup value={data.referralSource} onValueChange={(v) => set("referralSource", v)} className="space-y-2">
                    {["Word of Mouth", "Social Media", "Referred by Sankara Faculty", "Referred by Existing Sankara Trainee", "Sankara Website"].map((opt) => (
                      <div key={opt} className="flex items-center gap-2">
                        <RadioGroupItem value={opt} id={`ref-${opt}`} />
                        <Label htmlFor={`ref-${opt}`} className="font-normal cursor-pointer">{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                </FieldRow>
                {(data.referralSource === "Referred by Sankara Faculty" || data.referralSource === "Referred by Existing Sankara Trainee") && (
                  <FieldRow label="Name of referred Faculty / Existing Trainee">
                    <Input value={data.referredByName} onChange={(e) => set("referredByName", e.target.value)} />
                  </FieldRow>
                )}
                {data.referralSource === "Social Media" && (
                  <FieldRow label="Mention the Media Source">
                    <Input value={data.mediaSource} onChange={(e) => set("mediaSource", e.target.value)} placeholder="e.g., Instagram, LinkedIn…" />
                  </FieldRow>
                )}
              </div>
            )}

            {/* STEP 1: Personal Details */}
            {step === 1 && (
              <div className="space-y-5">
                <FieldRow label="Name in Full (First, Middle, Last/Family Name)" required>
                  <Input value={data.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Dr. Firstname Middlename Lastname" />
                </FieldRow>
                <FieldRow label="Permanent Address (including postal pin code)" required>
                  <Textarea value={data.permanentAddress} onChange={(e) => set("permanentAddress", e.target.value)} rows={3} placeholder="House no., Street, City, State, Pin code" />
                </FieldRow>
                <FieldRow label="Preferred Mailing Address" hint="If same as permanent address, enter N/A">
                  <Textarea value={data.mailingAddress} onChange={(e) => set("mailingAddress", e.target.value)} rows={2} placeholder="N/A or different address" />
                </FieldRow>
                <FieldRow label="Mobile Number" required hint="10 digits only">
                  <Input value={data.phone} onChange={(e) => set("phone", e.target.value)} placeholder="9876543210" maxLength={10} />
                </FieldRow>
                <FieldRow label="Email Address" required hint="All communications will be sent to this ID">
                  <Input type="email" value={data.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
                </FieldRow>
                <div className="grid grid-cols-2 gap-4">
                  <FieldRow label="Date of Birth" required>
                    <Input type="date" value={data.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} />
                  </FieldRow>
                  <FieldRow label="Marital Status">
                    <Select value={data.maritalStatus} onValueChange={(v) => set("maritalStatus", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {["Single", "Married", "Divorced", "Widowed"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FieldRow>
                </div>
                {data.maritalStatus === "Married" && (
                  <FieldRow label="Spouse Details (Name & Profession)">
                    <Input value={data.spouseDetails} onChange={(e) => set("spouseDetails", e.target.value)} />
                  </FieldRow>
                )}
                <FieldRow label="Do you have any health ailments and are on medications?">
                  <RadioGroup value={data.healthDeclaration} onValueChange={(v) => set("healthDeclaration", v)} className="flex gap-6">
                    <div className="flex items-center gap-2"><RadioGroupItem value="No" id="health-no" /><Label htmlFor="health-no" className="font-normal cursor-pointer">No</Label></div>
                    <div className="flex items-center gap-2"><RadioGroupItem value="Yes" id="health-yes" /><Label htmlFor="health-yes" className="font-normal cursor-pointer">Yes</Label></div>
                  </RadioGroup>
                </FieldRow>
                {data.healthDeclaration === "Yes" && (
                  <FieldRow label="Please provide details of your health condition">
                    <Textarea value={data.healthDetails} onChange={(e) => set("healthDetails", e.target.value)} rows={2} />
                  </FieldRow>
                )}
              </div>
            )}

            {/* STEP 2: Education */}
            {step === 2 && (
              <div className="space-y-5">
                <FieldRow label="Degree" required>
                  <Select value={data.degree} onValueChange={(v) => set("degree", v)}>
                    <SelectTrigger><SelectValue placeholder="Select degree" /></SelectTrigger>
                    <SelectContent>
                      {["MBBS", "BDS", "MD", "MS", "DNB", "Other"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FieldRow>
                <FieldRow label="Medical College Qualified From" hint="College name, City, State, Country">
                  <Textarea value={data.medicalCollege} onChange={(e) => set("medicalCollege", e.target.value)} rows={2} placeholder="AIIMS, New Delhi, Delhi, India" />
                </FieldRow>
                <FieldRow label="University from which MBBS Degree Awarded">
                  <Input value={data.university} onChange={(e) => set("university", e.target.value)} />
                </FieldRow>
                <div className="space-y-3">
                  <Label className="text-sm font-semibold">Postgraduate Qualifications</Label>
                  <div className="space-y-4 pl-2">
                    <div className="flex items-center gap-3">
                      <Checkbox id="do" checked={data.doQualification} onCheckedChange={(v) => set("doQualification", Boolean(v))} />
                      <Label htmlFor="do" className="font-normal cursor-pointer">DO (Diploma in Ophthalmology)</Label>
                    </div>
                    {data.doQualification && (
                      <FieldRow label="DO — College, University & Year of Qualification">
                        <Input value={data.doDetails} onChange={(e) => set("doDetails", e.target.value)} placeholder="AIIMS, Delhi University, 2019" />
                      </FieldRow>
                    )}
                    <div className="flex items-center gap-3">
                      <Checkbox id="msmd" checked={data.msMdQualification} onCheckedChange={(v) => set("msMdQualification", Boolean(v))} />
                      <Label htmlFor="msmd" className="font-normal cursor-pointer">MS / MD (Masters in Ophthalmology)</Label>
                    </div>
                    {data.msMdQualification && (
                      <FieldRow label="MS/MD — College, University & Year of Qualification">
                        <Input value={data.msMdDetails} onChange={(e) => set("msMdDetails", e.target.value)} placeholder="AIIMS, Delhi University, 2022" />
                      </FieldRow>
                    )}
                    <div className="flex items-center gap-3">
                      <Checkbox id="dnb" checked={data.dnbQualification} onCheckedChange={(v) => set("dnbQualification", Boolean(v))} />
                      <Label htmlFor="dnb" className="font-normal cursor-pointer">DNB (National Board)</Label>
                    </div>
                    {data.dnbQualification && (
                      <FieldRow label="DNB — Institution & Year of Qualification">
                        <Input value={data.dnbDetails} onChange={(e) => set("dnbDetails", e.target.value)} placeholder="LV Prasad Eye Institute, 2022" />
                      </FieldRow>
                    )}
                  </div>
                </div>
                <FieldRow label="Any Other Training / Certification undertaken">
                  <Textarea value={data.otherTraining} onChange={(e) => set("otherTraining", e.target.value)} rows={2} />
                </FieldRow>
                <FieldRow label="Medical Council Registration Number" required hint="Complete number and state of registration">
                  <Input value={data.medicalCouncilNumber} onChange={(e) => set("medicalCouncilNumber", e.target.value)} />
                </FieldRow>
              </div>
            )}

            {/* STEP 3: Clinical Skills */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-sm font-semibold">Diagnostic Skills</Label>
                  <p className="text-xs text-muted-foreground">Rate your proficiency for each diagnostic skill</p>
                  <div className="rounded-lg border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium">Procedure</th>
                          <th className="text-center px-2 py-2 font-medium text-xs">Beginner</th>
                          <th className="text-center px-2 py-2 font-medium text-xs">Intermediate</th>
                          <th className="text-center px-2 py-2 font-medium text-xs">Expert</th>
                        </tr>
                      </thead>
                      <tbody>
                        {DIAGNOSTIC_SKILLS.map((skill, i) => (
                          <tr key={skill} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                            <td className="px-3 py-2 text-sm">{skill}</td>
                            {["Beginner", "Intermediate", "Expert"].map((level) => (
                              <td key={level} className="text-center px-2 py-2">
                                <input
                                  type="radio"
                                  name={`diag-${skill}`}
                                  value={level}
                                  checked={data.diagnosticSkills[skill] === level}
                                  onChange={() => setData((d) => ({
                                    ...d,
                                    diagnosticSkills: { ...d.diagnosticSkills, [skill]: level }
                                  }))}
                                  className="accent-orange-500"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-semibold">Surgical Experience</Label>
                  <p className="text-xs text-muted-foreground">Enter number of surgeries performed</p>
                  <div className="rounded-lg border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium">Procedure</th>
                          <th className="text-center px-2 py-2 font-medium text-xs">Under Supervision</th>
                          <th className="text-center px-2 py-2 font-medium text-xs">Independently</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SURGICAL_PROCEDURES.map((proc, i) => (
                          <tr key={proc} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                            <td className="px-3 py-2">{proc}</td>
                            <td className="px-2 py-2 text-center">
                              <Input
                                type="number"
                                min="0"
                                className="w-20 h-7 text-center text-xs mx-auto"
                                value={data.surgicalExperience[proc]?.supervised ?? ""}
                                onChange={(e) => setData((d) => ({
                                  ...d,
                                  surgicalExperience: {
                                    ...d.surgicalExperience,
                                    [proc]: { ...d.surgicalExperience[proc]!, supervised: e.target.value }
                                  }
                                }))}
                              />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <Input
                                type="number"
                                min="0"
                                className="w-20 h-7 text-center text-xs mx-auto"
                                value={data.surgicalExperience[proc]?.independent ?? ""}
                                onChange={(e) => setData((d) => ({
                                  ...d,
                                  surgicalExperience: {
                                    ...d.surgicalExperience,
                                    [proc]: { ...d.surgicalExperience[proc]!, independent: e.target.value }
                                  }
                                }))}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FieldRow label="Total Surgeries Performed">
                    <Input type="number" min="0" value={data.totalSurgeries} onChange={(e) => set("totalSurgeries", e.target.value)} />
                  </FieldRow>
                </div>
                <FieldRow label="Publications (if any)">
                  <Textarea value={data.publications} onChange={(e) => set("publications", e.target.value)} rows={2} placeholder="List your publications…" />
                </FieldRow>
                <FieldRow label="Presentations (if any)">
                  <Textarea value={data.presentations} onChange={(e) => set("presentations", e.target.value)} rows={2} placeholder="List your presentations…" />
                </FieldRow>
              </div>
            )}

            {/* STEP 4: Documents & References */}
            {step === 4 && (
              <div className="space-y-6">
                <p className="text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded-lg p-3">
                  Please upload your documents to Google Drive, set them to "Anyone with the link can view", and paste the sharing links below.
                </p>
                <div className="space-y-4">
                  <Label className="text-sm font-semibold">Letter of Recommendation 1 (LOR 1)</Label>
                  <FieldRow label="Google Drive Link" required>
                    <Input value={data.lor1Url} onChange={(e) => set("lor1Url", e.target.value)} placeholder="https://drive.google.com/…" />
                  </FieldRow>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldRow label="Referee Name">
                      <Input value={data.lor1RefName} onChange={(e) => set("lor1RefName", e.target.value)} />
                    </FieldRow>
                    <FieldRow label="Referee Contact">
                      <Input value={data.lor1RefContact} onChange={(e) => set("lor1RefContact", e.target.value)} />
                    </FieldRow>
                  </div>
                  <FieldRow label="Referee Email">
                    <Input type="email" value={data.lor1RefEmail} onChange={(e) => set("lor1RefEmail", e.target.value)} />
                  </FieldRow>
                </div>
                <div className="border-t pt-5 space-y-4">
                  <Label className="text-sm font-semibold">Letter of Recommendation 2 (LOR 2)</Label>
                  <FieldRow label="Google Drive Link" required>
                    <Input value={data.lor2Url} onChange={(e) => set("lor2Url", e.target.value)} placeholder="https://drive.google.com/…" />
                  </FieldRow>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldRow label="Referee Name">
                      <Input value={data.lor2RefName} onChange={(e) => set("lor2RefName", e.target.value)} />
                    </FieldRow>
                    <FieldRow label="Referee Contact">
                      <Input value={data.lor2RefContact} onChange={(e) => set("lor2RefContact", e.target.value)} />
                    </FieldRow>
                  </div>
                  <FieldRow label="Referee Email">
                    <Input type="email" value={data.lor2RefEmail} onChange={(e) => set("lor2RefEmail", e.target.value)} />
                  </FieldRow>
                </div>
                <div className="border-t pt-5 space-y-4">
                  <Label className="text-sm font-semibold">Other Documents</Label>
                  <FieldRow label="Payment Screenshot (Google Drive link)" required>
                    <Input value={data.paymentUrl} onChange={(e) => set("paymentUrl", e.target.value)} placeholder="https://drive.google.com/…" />
                  </FieldRow>
                  <FieldRow label="Passport Photo (Google Drive link)" required>
                    <Input value={data.photoUrl} onChange={(e) => set("photoUrl", e.target.value)} placeholder="https://drive.google.com/…" />
                  </FieldRow>
                </div>
                <FieldRow label="Any other information you would like to share">
                  <Textarea value={data.otherInformation} onChange={(e) => set("otherInformation", e.target.value)} rows={3} />
                </FieldRow>
              </div>
            )}

            {/* STEP 5: Declaration */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-900 space-y-2">
                  <p className="font-semibold">Declaration</p>
                  <p>I hereby declare that all the information provided in this application form is true and correct to the best of my knowledge. I understand that any false or misleading information may result in disqualification or termination from the fellowship programme.</p>
                  <p>I also confirm that I have read and understood all the terms and conditions of the Sankara Academy of Vision Fellowship Programme.</p>
                </div>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="declaration"
                    checked={data.declarationAccepted}
                    onCheckedChange={(v) => set("declarationAccepted", Boolean(v))}
                  />
                  <Label htmlFor="declaration" className="font-normal cursor-pointer leading-relaxed">
                    I accept the above declaration and confirm that all information provided is accurate and complete.
                  </Label>
                </div>
                <div className="bg-muted rounded-lg p-4 space-y-2 text-sm">
                  <p className="font-semibold">Application Summary</p>
                  {[
                    ["Name", data.fullName],
                    ["Email", data.email],
                    ["Phone", data.phone],
                    ["Specialization", data.specialization],
                    ["Center Preference", data.centerPreference],
                    ["Degree", data.degree],
                  ].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-xs border-b pb-1 last:border-0">
                      <span className="text-muted-foreground">{k}</span>
                      <span className="font-medium">{v}</span>
                    </div>
                  ))}
                </div>
                {submitError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {submitError}
                  </div>
                )}
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
                disabled={step === 0}
                className="gap-2"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              {step < STEPS.length - 1 ? (
                <Button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={
                    (step === 0 && (!data.specialization || !data.centerPreference)) ||
                    (step === 1 && (!data.fullName || !data.email || !data.dateOfBirth || !data.phone || !data.permanentAddress))
                  }
                  className="gap-2 bg-gradient-to-r from-[#ff7a00] to-[#ff9f43] hover:opacity-90 border-0"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={!data.declarationAccepted || submitting}
                  className="gap-2 bg-gradient-to-r from-[#ff7a00] to-[#ff9f43] hover:opacity-90 border-0"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {submitting ? "Submitting…" : "Submit Application"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-white/40 text-xs mt-6">
          Sankara Eye Foundation — Sri Kanchi Kamakoti Medical Trust
        </p>
      </div>
    </div>
  );
}
