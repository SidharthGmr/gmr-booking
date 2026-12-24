import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';





import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { useMutation, useQuery } from '@tanstack/react-query';
import { LoginModel, VerifyTokenModel, ForgotPasswordModel, ResetPasswordTokenModel, CreateUserModel, RegisterCustomerModel, RegisterDriverModel } from '@cms/types';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const useLogin = () => {
  const mutationFn = async (model: LoginModel) => {
    return await unitOfService.AccountService.login(model);
  };

  return useMutation({
    mutationFn: mutationFn,
    onSettled: (response: { status?: number; data?: any } | undefined) => {
      if (response && response.status === 200 && response.data) {
        //invalidate query here if required
      }
    },
  });
};


// Public self-registration. The two endpoints decide the role server-side; neither mutation
// touches cached queries because a visitor signing up has no admin lists to refresh.
const useRegisterCustomer = () => {
  return useMutation({
    mutationFn: (model: RegisterCustomerModel) => unitOfService.AccountService.registerCustomer(model),
  });
};

const useRegisterDriver = () => {
  return useMutation({
    mutationFn: (model: RegisterDriverModel) => unitOfService.AccountService.registerDriver(model),
  });
};

const useRegisterFleetOwner = () => {
  return useMutation({
    mutationFn: (model: RegisterCustomerModel) => unitOfService.AccountService.registerFleetOwner(model),
  });
};

const useDbLogout = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const mutationFn = async (token: string) => {
    return unitOfService.AccountService.logout(token);
  };

  return useMutation({
    mutationFn,
    onSettled: (response) => {
      if (response && response.status === 200) {
      }
    },
    onError: (error) => {
      return error;
    },
  });
};


const useLogoutAllSession = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const mutationFn = async () => {
    return unitOfService.AccountService.logoutAllSession();
  };

  return useMutation({
    mutationFn,
    onSettled: (response) => {
      if (response && response.status === 200) {
      }
    },
    onError: (error) => {
      return error;
    },
  });
};

const useRefreshToken = (token: string, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['AccountService.AccountService', token],
    queryFn: async () => {
      if (!token) return null;
      return await unitOfService.AccountService.getRefreshToken(token);
    },
    enabled: enabled,
  });
};

const useCreateUser = () => {
  const mutationFn = async (model: CreateUserModel) => {
    return await unitOfService.AccountService.createUser(model);
  };

  return useMutation({
    // Was omitted, which made every useCreateUser().mutate() call throw
    // "No mutationFn found" at runtime.
    mutationFn,
    onError: (error) => {
      return error;
    },
  });
};

const useUpdateProfile = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const mutationFn = async (model: any) => {
    return await unitOfService.AccountService.updateProfile(model);
  };

  return useMutation({
    mutationFn,
    onError: (error) => {
      return error;
    },
  });
};

const useVerifyToken = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const mutationFn = async (model: VerifyTokenModel) => {
    return await unitOfService.AccountService.verifyToken(model);
  };

  return useMutation({
    mutationFn,
    onSettled: (response) => {
      if (response && (response.status === 200 || response.status === 201) && response.data) {
        // invalidate query here if required
      }
    },
    onError: (error) => {
      return error;
    },
  });
};

const useForgotPassword = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const mutationFn = async (model: ForgotPasswordModel) => {
    return await unitOfService.AccountService.forgotPassword(model);
  };

  return useMutation({
    mutationFn,
    onError: (error) => {
      return error;
    },
  });
};

const useResetPassword = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const mutationFn = async (model: ResetPasswordTokenModel) => {
    return await unitOfService.AccountService.resetPassword(model);
  };

  return useMutation({
    mutationFn,
    onError: (error) => {
      return error;
    },
  });
};

export {
  useCreateUser,
  useDbLogout,
  useRegisterCustomer,
  useRegisterDriver,
  useRegisterFleetOwner,
  useForgotPassword,
  useLogin,
  useLogoutAllSession,
  useRefreshToken,
  useResetPassword,
  useUpdateProfile,
  useVerifyToken,
};

