import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Upload, 
  FileText, 
  Camera, 
  Shield, 
  CheckCircle2, 
  AlertTriangle,
  User,
  MapPin,
  Phone,
  CreditCard,
  Eye,
  X,
  ChevronRight,
  ChevronLeft,
  Clock,
  Star,
  Smartphone,
  Globe
} from 'lucide-react';

interface KYCData {
  personalInfo: {
    firstName: string;
    lastName: string;
    middleName: string;
    dateOfBirth: string;
    gender: string;
    maritalStatus: string;
    nationality: string;
  };
  contact: {
    email: string;
    phone: string;
    alternatePhone: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  identity: {
    idType: string;
    idNumber: string;
    issueDate: string;
    expiryDate: string;
    idDocument: File | null;
    selfieDocument: File | null;
    proofOfAddress: File | null;
  };
  employment: {
    status: string;
    occupation: string;
    employer: string;
    monthlyIncome: string;
    sourceOfFunds: string;
  };
}

const KYCVerification = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewDocument, setPreviewDocument] = useState<{ type: string; url: string } | null>(null);
  
  const [kycData, setKycData] = useState<KYCData>({
    personalInfo: {
      firstName: '',
      lastName: '',
      middleName: '',
      dateOfBirth: '',
      gender: '',
      maritalStatus: '',
      nationality: 'Nigerian'
    },
    contact: {
      email: '',
      phone: '',
      alternatePhone: '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'Nigeria'
    },
    identity: {
      idType: '',
      idNumber: '',
      issueDate: '',
      expiryDate: '',
      idDocument: null,
      selfieDocument: null,
      proofOfAddress: null
    },
    employment: {
      status: '',
      occupation: '',
      employer: '',
      monthlyIncome: '',
      sourceOfFunds: ''
    }
  });

  const steps = [
    { 
      number: 1, 
      title: 'Personal Information', 
      icon: User,
      description: 'Basic personal details and demographics'
    },
    { 
      number: 2, 
      title: 'Contact Details', 
      icon: Phone,
      description: 'Address and contact information'
    },
    { 
      number: 3, 
      title: 'Identity Verification', 
      icon: Shield,
      description: 'Upload valid ID documents'
    },
    { 
      number: 4, 
      title: 'Employment & Income', 
      icon: CreditCard,
      description: 'Work details and income verification'
    },
    { 
      number: 5, 
      title: 'Review & Submit', 
      icon: CheckCircle2,
      description: 'Final review of all information'
    }
  ];

  const nigerianStates = [
    'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
    'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe',
    'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
    'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
    'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
  ];

  const idTypes = [
    { value: 'nin', label: 'National Identification Number (NIN)' },
    { value: 'bvn', label: 'Bank Verification Number (BVN)' },
    { value: 'passport', label: 'International Passport' },
    { value: 'drivers_license', label: "Driver's License" },
    { value: 'voters_card', label: "Voter's Card" },
  ];

  const handleFileUpload = (field: keyof KYCData['identity'], file: File) => {
    setKycData(prev => ({
      ...prev,
      identity: {
        ...prev.identity,
        [field]: file
      }
    }));
  };

  const handlePreviewDocument = (file: File, type: string) => {
    const url = URL.createObjectURL(file);
    setPreviewDocument({ type, url });
  };

  const closePreview = () => {
    if (previewDocument) {
      URL.revokeObjectURL(previewDocument.url);
      setPreviewDocument(null);
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      // Simulate API submission
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // In a real app, this would submit to backend
      console.log('KYC Data submitted:', kycData);
      
      // Show success state
      setCurrentStep(6); // Success step
      
    } catch (error) {
      console.error('KYC submission failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStepComplete = (stepNumber: number) => {
    switch (stepNumber) {
      case 1:
        return kycData.personalInfo.firstName && kycData.personalInfo.lastName && kycData.personalInfo.dateOfBirth;
      case 2:
        return kycData.contact.email && kycData.contact.phone && kycData.contact.address;
      case 3:
        return kycData.identity.idType && kycData.identity.idNumber && kycData.identity.idDocument;
      case 4:
        return kycData.employment.status && kycData.employment.occupation;
      default:
        return false;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <motion.div 
        className="text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="w-16 h-16 bg-gradient-to-r from-brand-blue to-brand-green rounded-full flex items-center justify-center mx-auto mb-4">
          <Shield className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-brand-charcoal-dark mb-2 font-heading">
          KYC Verification
        </h1>
        <p className="text-brand-charcoal-light text-lg">
          Complete your identity verification to unlock all Require.ng features
        </p>
        <div className="flex items-center justify-center gap-2 mt-4">
          <Clock className="w-4 h-4 text-brand-orange" />
          <span className="text-sm text-brand-charcoal-light">Estimated time: 5-10 minutes</span>
        </div>
      </motion.div>

      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <motion.div 
                className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  currentStep >= step.number 
                    ? 'bg-brand-blue border-brand-blue text-white' 
                    : isStepComplete(step.number)
                    ? 'bg-brand-green border-brand-green text-white'
                    : 'bg-white border-gray-300 text-gray-400'
                }`}
                whileHover={{ scale: 1.05 }}
              >
                {isStepComplete(step.number) && currentStep > step.number ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <step.icon className="w-6 h-6" />
                )}
              </motion.div>
              {index < steps.length - 1 && (
                <div className={`w-20 h-1 mx-2 transition-all duration-300 ${
                  currentStep > step.number ? 'bg-brand-green' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>
        
        <div className="text-center">
          <h3 className="text-xl font-semibold text-brand-charcoal-dark">
            {steps[currentStep - 1]?.title}
          </h3>
          <p className="text-sm text-brand-charcoal-light mt-1">
            {steps[currentStep - 1]?.description}
          </p>
        </div>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-2 border-gray-200 shadow-lg">
            <CardContent className="p-8">
              
              {/* Step 1: Personal Information */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-base font-medium">
                        First Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="firstName"
                        value={kycData.personalInfo.firstName}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, firstName: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="Enter your first name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-base font-medium">
                        Last Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="lastName"
                        value={kycData.personalInfo.lastName}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, lastName: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="Enter your last name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="middleName" className="text-base font-medium">
                        Middle Name
                      </Label>
                      <Input
                        id="middleName"
                        value={kycData.personalInfo.middleName}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, middleName: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="Enter your middle name (optional)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth" className="text-base font-medium">
                        Date of Birth <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={kycData.personalInfo.dateOfBirth}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, dateOfBirth: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender" className="text-base font-medium">
                        Gender <span className="text-red-500">*</span>
                      </Label>
                      <Select value={kycData.personalInfo.gender} onValueChange={(value) => 
                        setKycData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, gender: value }
                        }))
                      }>
                        <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="maritalStatus" className="text-base font-medium">
                        Marital Status
                      </Label>
                      <Select value={kycData.personalInfo.maritalStatus} onValueChange={(value) => 
                        setKycData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, maritalStatus: value }
                        }))
                      }>
                        <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select marital status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single</SelectItem>
                          <SelectItem value="married">Married</SelectItem>
                          <SelectItem value="divorced">Divorced</SelectItem>
                          <SelectItem value="widowed">Widowed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Contact Information */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-base font-medium">
                        Email Address <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={kycData.contact.email}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, email: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="your.email@example.com"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-base font-medium">
                        Phone Number <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={kycData.contact.phone}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, phone: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="+234 xxx xxx xxxx"
                      />
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <Label htmlFor="address" className="text-base font-medium">
                        Residential Address <span className="text-red-500">*</span>
                      </Label>
                      <Textarea
                        id="address"
                        value={kycData.contact.address}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, address: e.target.value }
                        }))}
                        className="min-h-[100px] border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="Enter your full residential address"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-base font-medium">
                        City <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="city"
                        value={kycData.contact.city}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, city: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="Enter your city"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="state" className="text-base font-medium">
                        State <span className="text-red-500">*</span>
                      </Label>
                      <Select value={kycData.contact.state} onValueChange={(value) => 
                        setKycData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, state: value }
                        }))
                      }>
                        <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select your state" />
                        </SelectTrigger>
                        <SelectContent>
                          {nigerianStates.map(state => (
                            <SelectItem key={state} value={state.toLowerCase()}>{state}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Identity Verification */}
              {currentStep === 3 && (
                <div className="space-y-8">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="idType" className="text-base font-medium">
                        ID Type <span className="text-red-500">*</span>
                      </Label>
                      <Select value={kycData.identity.idType} onValueChange={(value) => 
                        setKycData(prev => ({
                          ...prev,
                          identity: { ...prev.identity, idType: value }
                        }))
                      }>
                        <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select ID type" />
                        </SelectTrigger>
                        <SelectContent>
                          {idTypes.map(type => (
                            <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="idNumber" className="text-base font-medium">
                        ID Number <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="idNumber"
                        value={kycData.identity.idNumber}
                        onChange={(e) => setKycData(prev => ({
                          ...prev,
                          identity: { ...prev.identity, idNumber: e.target.value }
                        }))}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue"
                        placeholder="Enter ID number"
                      />
                    </div>
                  </div>

                  {/* Document Upload Section */}
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-brand-charcoal-dark">
                      Required Documents
                    </h3>
                    
                    <div className="grid md:grid-cols-3 gap-6">
                      {/* ID Document Upload */}
                      <DocumentUpload
                        title="Government ID"
                        description="Clear photo of your government-issued ID"
                        file={kycData.identity.idDocument}
                        onFileSelect={(file) => handleFileUpload('idDocument', file)}
                        onPreview={(file) => handlePreviewDocument(file, 'ID Document')}
                        required
                      />

                      {/* Selfie Upload */}
                      <DocumentUpload
                        title="Selfie with ID"
                        description="Take a selfie holding your ID"
                        file={kycData.identity.selfieDocument}
                        onFileSelect={(file) => handleFileUpload('selfieDocument', file)}
                        onPreview={(file) => handlePreviewDocument(file, 'Selfie')}
                        required
                        icon={Camera}
                      />

                      {/* Proof of Address */}
                      <DocumentUpload
                        title="Proof of Address"
                        description="Utility bill or bank statement"
                        file={kycData.identity.proofOfAddress}
                        onFileSelect={(file) => handleFileUpload('proofOfAddress', file)}
                        onPreview={(file) => handlePreviewDocument(file, 'Proof of Address')}
                        required
                      />
                    </div>

                    {/* Document Requirements */}
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <h4 className="font-semibold text-brand-blue mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Document Requirements
                      </h4>
                      <ul className="text-sm text-brand-charcoal-light space-y-1">
                        <li>• Documents must be clear and legible</li>
                        <li>• Maximum file size: 5MB per document</li>
                        <li>• Accepted formats: JPG, PNG, PDF</li>
                        <li>• All four corners of documents must be visible</li>
                        <li>• Documents must be current and not expired</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-8 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className="flex items-center gap-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>

                {currentStep < steps.length ? (
                  <Button
                    onClick={nextStep}
                    disabled={!isStepComplete(currentStep)}
                    className="flex items-center gap-2 bg-brand-orange hover:bg-brand-orange-dark text-white"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-brand-green hover:bg-brand-green-dark text-white"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit KYC'}
                    <CheckCircle2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Document Preview Modal */}
      {previewDocument && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">{previewDocument.type}</h3>
              <Button variant="ghost" size="sm" onClick={closePreview}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-4">
              <img 
                src={previewDocument.url} 
                alt={previewDocument.type}
                className="w-full h-auto max-h-[60vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Document Upload Component
interface DocumentUploadProps {
  title: string;
  description: string;
  file: File | null;
  onFileSelect: (file: File) => void;
  onPreview: (file: File) => void;
  required?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}

const DocumentUpload = ({ 
  title, 
  description, 
  file, 
  onFileSelect, 
  onPreview, 
  required = false,
  icon: Icon = FileText
}: DocumentUploadProps) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      onFileSelect(selectedFile);
    }
  };

  return (
    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-brand-blue transition-colors">
      <Icon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
      <h4 className="font-semibold text-brand-charcoal-dark mb-2">
        {title} {required && <span className="text-red-500">*</span>}
      </h4>
      <p className="text-sm text-brand-charcoal-light mb-4">{description}</p>
      
      {file ? (
        <div className="space-y-3">
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center justify-center gap-2 text-green-700">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">{file.name}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPreview(file)}
              className="flex-1"
            >
              <Eye className="w-4 h-4 mr-2" />
              Preview
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => document.getElementById(`file-${title}`)?.click()}
              className="flex-1"
            >
              Replace
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => document.getElementById(`file-${title}`)?.click()}
          className="border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white"
        >
          <Upload className="w-4 h-4 mr-2" />
          Upload File
        </Button>
      )}
      
      <input
        id={`file-${title}`}
        type="file"
        accept="image/*,.pdf"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};

export default KYCVerification;
