import { useState } from 'react';

const initialFormData = {
  name: '',
  fatherName: '',
  motherName: '',
  idCardNumber: '',
  dateOfBirth: '',
  gender: '',
  addressPresent: '',
  addressPermanent: '',
  phoneNumber: '',
  emergencyPhoneNumber: '',
  email: '',
  accountHolder: '',
  bankName: '',
  branchName: '',
  branchCode: '',
  accountNumber: '',
  ibanNumber: '',
  designation: '',
  department: '',
  joiningDate: '',
  salary: '',
  employCode: '',
  idPicFront: null,
  idPicBack: null,
  resume: null,
  lastQualificationDoc: null,
  idCardDoc: null,
  offerLetter: null,
  contractPaper: null,
  passportImage: null,
};

const FormComponent = ({ onSubmit, page = 'profile-complete' }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [previewUrls, setPreviewUrls] = useState({}); // For image previews
  const [currentStep, setCurrentStep] = useState(1);

  const totalSteps = 6; // One for each section

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (field, file) => {
    setFormData(prev => ({ ...prev, [field]: file }));
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrls(prev => ({ ...prev, [field]: url }));
    } else {
      setPreviewUrls(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };
const error=(idCardNumber)=>{
              if(idCardNumber.length !== 13)
                { alert("CNIC number must be 13 digits long"); }
};

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(formData);
      <dashboard />
    }
    // Or send to API, etc.
  };

  const renderImagePreview = (field) => {
    if (previewUrls[field]) {
      return (
        <div className="mt-2">
          <img 
            src={previewUrls[field]} 
            alt={`${field} preview`} 
            className="w-30 h-30 rounded border"
          />
        </div>
      );
    }
    return null;
  };

  const renderPersonalDetails = () => (
    <div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Full Name:</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter Your Name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Father's Name:</label>
        <input
          type="text"
          value={formData.fatherName}
          onChange={(e) => handleChange('fatherName', e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter Your Father's Name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none bg-gray-200 focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Mother's Name:</label>
        <input
          type="text"
          value={formData.motherName}
          onChange={(e) => handleChange('motherName', e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter Your Mother's Name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">ID Card Number:</label>
        <input
          type="text"
          value={formData.idCardNumber}
          onChange={(e) => handleChange('idCardNumber', e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter 13 Digit CNIC number without Dashes"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
            onBlur={()=>error(formData.idCardNumber)}
            maxLength={13}
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Date of Birth:</label>
        <input
          type="date"
          value={formData.dateOfBirth}
          onChange={(e) => handleChange('dateOfBirth', e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 bg-gray-200 focus:ring-blue-500"
          
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Gender:</label>
        <select
          value={formData.gender}
          onChange={(e) => handleChange('gender', e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 bg-gray-200 focus:ring-blue-500"
        >
          <option value="">Select Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">ID Pic Front:</label>
        <div className="flex-1">
          <input
            id="idPicFront"
            type="file"
            accept="image/*"
            capture="environment" // Use device camera
            onChange={(e) => handleFileChange('idPicFront', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 bg-gray-200 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required
          />
        </div>
        {renderImagePreview('idPicFront')}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">ID Pic Back:</label>
        <div className="flex-1">
          <input
            id="idPicBack"
            type="file"
            accept="image/*"
            capture="environment" // Use device camera
            onChange={(e) => handleFileChange('idPicBack', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 bg-gray-200 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required
          />
        </div>
        {renderImagePreview('idPicBack')}
      </div>
    </div>
  );

  const renderContactDetails = () => (
    <div>
          <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Address as Per Cnic:<span className='text-red'>*</span></label>
        <textarea
          value={formData.addressPermanent}
          onChange={(e) => handleChange('addressPermanent', e.target.value)}
          placeholder="Sector E, House # 83 , DHA Phase 2, Islamabad, Pakistan."
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          rows={2}
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Present Address:</label>
        <textarea
          value={formData.addressPresent}
          onChange={(e) => handleChange('addressPresent', e.target.value)}
          placeholder="Sector E, House # 52 , DHA Phase 2, Islamabad, Pakistan.s"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          rows={2}
          required
        />
      </div>
      <div className="mb-4 flex items-center"> 
        <label className="block text-sm font-medium text-gray-700 w-1/4">Phone Number:</label>
        <input
          type="tel"
          value={formData.phoneNumber}
          onChange={(e) => handleChange('phoneNumber', e.target.value)}
          placeholder="00923001234567"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Emergency Phone:</label>
        <input
          type="tel"
          value={formData.emergencyPhoneNumber}
          onChange={(e) => handleChange('emergencyPhoneNumber', e.target.value)}
          placeholder="00923001234567"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Email:</label>
        <input
          type="email"
          value={formData.email}
          onChange={(e) => handleChange('email', e.target.value)}
          placeholder="example@gmamil.com"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
    </div>
  );

  const renderBankDetails = () => (
    <div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Account Holder:</label>
        <input
          type="text"
          value={formData.accountHolder}
          onChange={(e) => handleChange('accountHolder', e.target.value)}
          placeholder="Enter name of Account Holder"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Bank Name:</label>
        <input
          type="text"
          value={formData.bankName}
          onChange={(e) => handleChange('bankName', e.target.value)}
          placeholder="Enter Bank Name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Branch Name:</label>
        <input
          type="text"
          value={formData.branchName}
          onChange={(e) => handleChange('branchName', e.target.value)}
          placeholder="Enter Branch Name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Branch Code:</label>
        <input
          type="text"
          value={formData.branchCode}
          onChange={(e) => handleChange('branchCode', e.target.value)}
          placeholder="Enter Branch Code"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Account Number:</label>
        <input
          type="text"
          value={formData.accountNumber}
          onChange={(e) => handleChange('accountNumber', e.target.value)}
          placeholder="0000001123456702"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">IBAN Number:</label>
        <input
          type="text"
          value={formData.ibanNumber}
          onChange={(e) => handleChange('ibanNumber', e.target.value)}
          placeholder="PK36SCBL0000001123456789"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
    </div>
  );

  const renderEducationDetails = () => (
    <div>     
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Last Qualification Doc:</label>
        <div className="flex-1 flex">
            
          <input
            id="lastQualificationDoc"
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => handleFileChange('lastQualificationDoc', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 bg-gray-200"
            required
          />
        </div>
        {renderImagePreview('lastQualificationDoc')}
      </div>
    </div>
  );

  const renderEmploymentDetails = () => (
    <div>
     <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Designation:</label>
        <input
          type="text"
          value={formData.designation}
          onChange={(e) => handleChange('designation', e.target.value)}
          placeholder="Frontend Developer"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Department:</label>
        <input
          type="text"
          value={formData.department}
          onChange={(e) => handleChange('department', e.target.value)}
          placeholder="Development"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Joining Date:</label>
        <input
          type="date"
          value={formData.joiningDate}
          onChange={(e) => handleChange('joiningDate', e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Salary:</label>
        <input
          type="number"
          value={formData.salary}
          onChange={(e) => handleChange('salary', e.target.value)}
          placeholder="25000"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
          required
        />
      </div>
      <div className="mb-4 flex items-center">
        <label className="block text-sm font-medium text-gray-700 w-1/4">Employee Code:</label>
        <input
          type="text"
          value={formData.employCode}
          onChange={(e) => handleChange('employCode', e.target.value)}
          placeholder="Enter Employee Code"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-200"
        />
      </div>
    </div>
  );

  const renderDocumentDetails = () => (
    <div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Resume:</label>
        <div className="flex-1">
          <input
            id="resume"
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => handleFileChange('resume', e.target.files[0])}
            className="w-full px-4 py-2 border bg-gray-200 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required
          />
        </div>
        {renderImagePreview('resume')}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">ID Card Doc:</label>
        <div className="flex-1">
          <input
            id="idCardDoc"
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => handleFileChange('idCardDoc', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 bg-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required
          />
        </div>
        {renderImagePreview('idCardDoc')}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Offer Letter:</label>
        <div className="flex-1">
          <input
            id="offerLetter"
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => handleFileChange('offerLetter', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            
          />
        </div>
        {renderImagePreview('offerLetter')}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Contract Paper:</label>
        <div className="flex-1">
          <input
            id="contractPaper"
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => handleFileChange('contractPaper', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none bg-gray-200 focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required
          />
        </div>
        {renderImagePreview('contractPaper')}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Passport Image:</label>
        <div className="flex-1">
          <input
            id="passportImage"
            type="file"
            accept="image/*"
            capture="environment" // Use device camera
            onChange={(e) => handleFileChange('passportImage', e.target.files[0])}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none bg-gray-200 focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            required
          />
        </div>
        {renderImagePreview('passportImage')}
      </div>
    </div>
  );

  const steps = [
    { id: 1, title: 'Personal Details', content: renderPersonalDetails( ) },
    { id: 2, title: 'Contact Details', content: renderContactDetails() },
    { id: 3, title: 'Bank Details', content: renderBankDetails() },
    { id: 4, title: 'Education Details', content: renderEducationDetails() },
    { id: 5, title: 'Employment Details', content: renderEmploymentDetails() },
    { id: 6, title: 'Documents', content: renderDocumentDetails() },
  ];

  if (page === 'signup') {
   return <div>Signup page - Redirecting to profile completion...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8 text-white">Complete Your Profile</h1>
        <p className="text-center text-white mb-8">Please fill in your details to get started.</p>
        
        <form onSubmit={handleSubmit} className="bg-white shadow-lg rounded-lg p-6">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">{steps[currentStep - 1].title}</h2>
              <div className="flex space-x-2">
                {Array.from({ length: totalSteps }, (_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full ${currentStep > i + 1 ? 'bg-gradient-to-br from-blue-500 to-purple-600' : currentStep === i + 1 ? 'bg-gradient-to-br from-blue-500 to-purple-600' : 'bg-gray-300'}`}
                  />
                ))}
              </div>
            </div>
            {steps[currentStep - 1].content}
          </div>

          <div className="flex justify-between">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="px-6 py-2 bg-gradient-to-br from-blue-300 to-purple-300 text-white rounded-lg transition"
              >
                Previous
              </button>
            )}
            <div className="flex-1" />
            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={nextStep}
                className="px-6 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg transition"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                className="px-6 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg transition"
              >
                Submit Profile
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default FormComponent;