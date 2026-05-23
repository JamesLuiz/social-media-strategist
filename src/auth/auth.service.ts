import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { randomBytes } from 'crypto';
import { User, UserDocument } from '../users/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwt: JwtService,
  ) {}

  private newUserId() {
    return `user_${randomBytes(8).toString('hex')}`;
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userModel.findOne({ email }).exec();
    if (existing) throw new ConflictException('Email already registered');

    const user_id = this.newUserId();
    const password = await bcrypt.hash(dto.password, 10);
    await this.userModel.create({
      user_id,
      name: dto.name.trim(),
      email,
      password,
      role: 'content_creator',
      created_at: new Date().toISOString(),
    });

    return this.buildAuthResponse({
      user_id,
      name: dto.name.trim(),
      email,
      role: 'content_creator',
    });
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.userModel.findOne({ email }).exec();
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid email or password');

    return this.buildAuthResponse({
      user_id: user.user_id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  }

  private buildAuthResponse(user: {
    user_id: string;
    name: string;
    email: string;
    role: string;
  }) {
    const access_token = this.jwt.sign({
      sub: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    return {
      success: true,
      message: 'Authenticated',
      access_token,
      session_token: access_token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
