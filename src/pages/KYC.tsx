import React, { useMemo, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { kycAPI } from '@/services/api';
import { toast } from 'sonner';

const KYC: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    // Flow state (minimal: 0 consent, 1 personal, 2 id upload)
    const [step, setStep] = useState<number>(0);
    const [consent, setConsent] = useState(false);

    // Step 1: Personal
    const [fullName, setFullName] = useState('');
    const [dob, setDob] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [stateNg, setStateNg] = useState('');
    const [proofOfAddress, setProofOfAddress] = useState<File | null>(null);
    const [sourceOfFunds, setSourceOfFunds] = useState('');
    const [incomeRange, setIncomeRange] = useState('');

    // Step 2: Identity (minimal - front only)
    const [docType, setDocType] = useState('NATIONAL_ID');
    const [frontFile, setFrontFile] = useState<File | null>(null);
    // Minimal excludes back/selfie/address/source-of-funds

    const [submitting, setSubmitting] = useState(false);

    const validEmail = useMemo(() => /.+@.+\..+/.test(email), [email]);
    const validPhone = useMemo(() => /^\+?[0-9]{7,15}$/.test(phone), [phone]);
    const fileOk = (f: File | null) => {
        if (!f) return false;
        const okType = ['image/png','image/jpeg'].includes(f.type);
        const okSize = f.size <= 2 * 1024 * 1024; // 2MB
        return okType && okSize;
    };

    const stepValid = useMemo(() => {
        if (step === 0) return consent;
        if (step === 1) return fullName.trim().length > 2 && !!dob && validPhone && !!email; // All required fields
        if (step === 2) return fileOk(frontFile);
        return false;
    }, [step, consent, fullName, dob, validPhone, email, frontFile]);

    const handleSubmit = async () => {
        if (!stepValid) return;
        try {
            setSubmitting(true);
            const formData = new FormData();
            // Backend expects: document_type, personal_info, documents[]
            formData.append('document_type', docType);
            // Split name into first/last per backend requiredFields
            const [firstName, ...rest] = fullName.trim().split(/\s+/);
            const lastName = rest.join(' ') || 'NA';
            const personalInfo = {
                first_name: firstName,
                last_name: lastName,
                date_of_birth: dob,
                address: address || 'Provided', // Use address field or fallback
                phone: phone,
                email: email
            };
            
            console.log('Sending personal info:', personalInfo);
            formData.append('personal_info', JSON.stringify(personalInfo));
            if (frontFile) formData.append('documents', frontFile);
            formData.append('consentAccepted', consent ? 'true' : 'false');

            await kycAPI.submitDocument(formData);
            toast.success('KYC submitted. We are reviewing your information.');
            navigate('/dashboard');
        } catch (e: any) {
            console.error('KYC submission error:', e?.response?.data);
            const errorData = e?.response?.data;
            let msg = 'Failed to submit KYC. Please try again.';
            
            if (errorData?.code === 'INCOMPLETE_PERSONAL_INFO') {
                const missingFields = errorData.missing_fields || [];
                msg = `Missing required information: ${missingFields.join(', ')}. Please fill in all fields.`;
            } else if (errorData?.message) {
                msg = errorData.message;
            }
            
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const progressPct = useMemo(() => ((step) / 2) * 100, [step]);

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <main className="max-w-3xl mx-auto px-6 py-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-semibold text-gray-900">Verify Your Identity</h1>
                        <p className="text-gray-600">We verify your identity to comply with regulations and secure your account.</p>
                    </div>
                    <div className="w-40">
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-2 bg-green-600" style={{ width: `${progressPct}%` }} />
                        </div>
                        <div className="text-xs text-gray-600 mt-1 text-right">Step {step} of 2</div>
                    </div>
                </div>

                <div className="space-y-6 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    {step === 0 && (
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900 mb-2">Introduction & Consent</h2>
                            <p className="text-sm text-gray-700 mb-4">We need to verify your identity to comply with Nigerian laws and secure your account. By proceeding, you agree to our Privacy Policy.</p>
                            <ul className="mb-4 text-gray-700 list-disc pl-5 text-sm">
                                <li>Unlock transactions and withdrawals</li>
                                <li>Increase your limits</li>
                                <li>Protect your funds from fraud</li>
                            </ul>
                            <label className="flex items-start space-x-2 text-sm text-gray-800">
                                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
                                <span>I consent to the processing of my data under the NDPR. See our <a href="/privacy" className="text-green-700 underline">Privacy Policy</a>.</span>
                            </label>
                        </section>
                    )}

                    {step === 1 && (
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Step 1: Personal Information</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm text-gray-700">Full legal name</label>
                                    <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. John Olu Adebayo" />
                                </div>
                                <div>
                                    <label className="text-sm text-gray-700">Date of birth</label>
                                    <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                                </div>
                                <div>
                                    <label className="text-sm text-gray-700">Phone number</label>
                                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+2348012345678" />
                                    {!validPhone && phone && <div className="text-xs text-red-600 mt-1">Enter a valid phone number.</div>}
                                </div>
                                <div>
                                    <label className="text-sm text-gray-700">Email address</label>
                                    <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                                    {!validEmail && email && <div className="text-xs text-red-600 mt-1">Enter a valid email address.</div>}
                                </div>
                                <div className="md:col-span-2 text-xs text-gray-500">Tip: Use your BVN-linked number for faster verification.</div>
                            </div>
                        </section>
                    )}

                    {step === 2 && (
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900 mb-2">Step 2: Government-issued ID</h2>
                            <p className="text-sm text-gray-600 mb-4">Accepted IDs: National ID, Driver's License, International Passport (PNG/JPG up to 2MB).</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm text-gray-700">Document type</label>
                                    <select value={docType} onChange={(e) => setDocType(e.target.value)} className="w-full border-gray-200 rounded-md text-sm h-10">
                                        <option value="NATIONAL_ID">National ID</option>
                                        <option value="DRIVERS_LICENSE">Driver's License</option>
                                        <option value="PASSPORT">International Passport</option>
                                    </select>
                                </div>
                                <div className="hidden md:block" />
                                <div>
                                    <label className="text-sm text-gray-700">Front of ID</label>
                                    <Input type="file" accept="image/png,image/jpeg" onChange={(e) => setFrontFile(e.target.files?.[0] || null)} />
                                    {frontFile && !fileOk(frontFile) && <div className="text-xs text-red-600 mt-1">Invalid file (PNG/JPG, max 2MB).</div>}
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">Tips: Clear, well-lit photo; all corners visible; no glare or blur.</p>
                        </section>
                    )}

                    {step === 3 && (
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900 mb-2">Step 3: Address Verification</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <label className="text-sm text-gray-700">Residential address</label>
                                    <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, City" />
                                </div>
                                <div>
                                    <label className="text-sm text-gray-700">State</label>
                                    <select value={stateNg} onChange={(e) => setStateNg(e.target.value)} className="w-full border-gray-200 rounded-md text-sm h-10">
                                        <option value="">Select state</option>
                                        {['Lagos','Abuja','Rivers','Kano','Oyo','Kaduna','Ogun','Edo','Enugu','Anambra','Imo','Akwa Ibom','Delta','Osun','Ondo','Benue','Borno','Bayelsa','Cross River','Niger','Kwara','Kogi','Plateau','Abia','Adamawa','Bauchi','Ebonyi','Ekiti','Gombe','Jigawa','Katsina','Kebbi','Nasarawa','Sokoto','Taraba','Yobe','Zamfara'].map(s => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-700">Proof of address (utility bill or bank statement, ≤3 months)</label>
                                    <Input type="file" accept="image/png,image/jpeg,application/pdf" onChange={(e) => setProofOfAddress(e.target.files?.[0] || null)} />
                                    {proofOfAddress && !fileOk(proofOfAddress) && <div className="text-xs text-red-600 mt-1">Invalid file (PNG/JPG/PDF, max 5MB).</div>}
                                </div>
                            </div>
                        </section>
                    )}

                    {step === 4 && (
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900 mb-2">Step 4: Source of Funds</h2>
                            <div className="space-y-3">
                                <div className="text-sm text-gray-700">Select your primary source of funds</div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    {['salary','freelance','business','investment','gift','other'].map((opt) => (
                                        <label key={opt} className={`flex items-center space-x-2 border rounded-md px-3 h-10 ${sourceOfFunds===opt?'border-green-600 bg-green-50':'border-gray-200'}`}>
                                            <input type="radio" name="sof" value={opt} checked={sourceOfFunds===opt} onChange={() => setSourceOfFunds(opt as any)} />
                                            <span className="capitalize">{opt}</span>
                                        </label>
                                    ))}
                                </div>
                                <div className="pt-2">
                                    <label className="text-sm text-gray-700">Estimated monthly income</label>
                                    <select value={incomeRange} onChange={(e) => setIncomeRange(e.target.value)} className="w-full border-gray-200 rounded-md text-sm h-10 mt-1">
                                        <option value="">Select range</option>
                                        <option value="<50000">₦0 – ₦50,000</option>
                                        <option value="50000-150000">₦50,000 – ₦150,000</option>
                                        <option value="150000-500000">₦150,000 – ₦500,000</option>
                                        <option value=">500000">₦500,000+</option>
                                    </select>
                                </div>
                            </div>
                        </section>
                    )}

                    <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-500">All information is encrypted and securely stored. We do not share your data with third parties.</div>
                        <div className="flex items-center space-x-2">
                            {step > 0 && (
                                <Button 
                                    variant="outline" 
                                    onClick={() => setStep((s) => Math.max(0, s-1))} 
                                    className="border-gray-400 text-gray-900 hover:bg-gray-100 hover:border-gray-500"
                                >
                                    Back
                                </Button>
                            )}
                            {step < 2 && (
                                <Button disabled={!stepValid} onClick={() => setStep((s) => Math.min(4, s+1))} className="bg-green-600 hover:bg-green-700 text-white">Next</Button>
                            )}
                            {step === 2 && (
                                <Button disabled={!stepValid || submitting} onClick={handleSubmit} className="bg-green-600 hover:bg-green-700 text-white">{submitting ? 'Submitting…' : 'Submit for Review'}</Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-6 text-sm text-gray-600">
                    After submission, your status becomes <span className="font-semibold">Verification Pending</span> (1–3 business days). Need help? <a href="/help-center" className="text-green-700 underline">Contact Support</a>.
                    <Button variant="outline" onClick={async () => {
                        try {
                            const res = await kycAPI.getStatus();
                            toast.success(`KYC Status: ${res.data?.status || 'unknown'}`);
                        } catch (_) { toast.error('Failed to fetch KYC status'); }
                    }} className="ml-3 h-7 text-xs">Check Status</Button>
                </div>
            </main>
            <Footer />
        </div>
    );
};

export default KYC;


