import bcrypt from 'bcryptjs';
import { injectable } from 'inversify';
import { env } from '../config/env';
import { IPasswordService } from '../interfaces/services';

@injectable()
export class PasswordService implements IPasswordService {
  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, env.BCRYPT_SALT_ROUNDS);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
