
import * as Yup from 'yup';
import { OTPModel } from '@cms/types';

const OtpSchema: Yup.ObjectSchema<OTPModel> = Yup.object().shape({
  otp: Yup.number().required('OTP is required'),
});

export default OtpSchema;
