import React from 'react';
import FormInput from './FormInput';

interface FarmerPilotFieldsProps {
  values: any;
  errors: any;
  touched: any;
  handleChange: any;
  handleBlur: any;
  setFieldValue: any;
}

const FarmerPilotFields: React.FC<FarmerPilotFieldsProps> = ({
  values,
  errors,
  touched,
  handleChange,
  handleBlur,
  setFieldValue
}) => {
  if (values.roleId !== 'farmer') return null;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 mt-8 border-t border-stone-200 pt-8">
      {/* Identity */}
      <div>
        <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
          Farmer Identity (Pilot Required)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="NIN" name="nin" type="text" placeholder="National ID Number" value={values.nin} onChange={handleChange} onBlur={handleBlur} error={errors.nin} touched={touched.nin} />
          <FormInput label="Gender" name="gender" type="text" placeholder="Male / Female / Other" value={values.gender} onChange={handleChange} onBlur={handleBlur} error={errors.gender} touched={touched.gender} />
          <FormInput label="Date of Birth" name="dateOfBirth" type="date" value={values.dateOfBirth} onChange={handleChange} onBlur={handleBlur} error={errors.dateOfBirth} touched={touched.dateOfBirth} />
        </div>
      </div>

      {/* Household */}
      <div>
        <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
          Household Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormInput label="Household Size" name="householdSize" type="number" placeholder="Number of people" value={values.householdSize} onChange={handleChange} onBlur={handleBlur} error={errors.householdSize} touched={touched.householdSize} />
          <FormInput label="Dependents" name="dependents" type="number" placeholder="Number of dependents" value={values.dependents} onChange={handleChange} onBlur={handleBlur} error={errors.dependents} touched={touched.dependents} />
          <FormInput label="Education Level" name="educationLevel" type="text" placeholder="e.g. Primary, Secondary" value={values.educationLevel} onChange={handleChange} onBlur={handleBlur} error={errors.educationLevel} touched={touched.educationLevel} />
        </div>
      </div>

      {/* Farm */}
      <div>
        <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
          Farm Details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Land Tenure" name="landTenure" type="text" placeholder="Owned, Rented, Family" value={values.landTenure} onChange={handleChange} onBlur={handleBlur} error={errors.landTenure} touched={touched.landTenure} />
          <FormInput label="Farm Size (Hectares)" name="farmSize" type="number" placeholder="e.g. 2.5" value={values.farmSize} onChange={handleChange} onBlur={handleBlur} error={errors.farmSize} touched={touched.farmSize} />
        </div>
      </div>

      {/* Vulnerability */}
      <div>
        <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider mb-4">
          Vulnerability Indicators
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput label="Income Band" name="incomeBand" type="text" placeholder="e.g. Low, Medium" value={values.incomeBand} onChange={handleChange} onBlur={handleBlur} error={errors.incomeBand} touched={touched.incomeBand} />
          <FormInput label="Support Received Before?" name="supportReceived" type="text" placeholder="Yes / No" value={values.supportReceived} onChange={handleChange} onBlur={handleBlur} error={errors.supportReceived} touched={touched.supportReceived} />
          <FormInput label="Market Access" name="marketAccess" type="text" placeholder="e.g. Good, Poor" value={values.marketAccess} onChange={handleChange} onBlur={handleBlur} error={errors.marketAccess} touched={touched.marketAccess} />
          <FormInput label="Distance to Market (km)" name="distanceToMarket" type="number" placeholder="e.g. 10.5" value={values.distanceToMarket} onChange={handleChange} onBlur={handleBlur} error={errors.distanceToMarket} touched={touched.distanceToMarket} />
        </div>
      </div>
    </div>
  );
};

export default FarmerPilotFields;
