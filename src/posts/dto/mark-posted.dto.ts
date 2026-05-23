import { IsOptional, IsString } from 'class-validator';

export class MarkPostedDto {
  @IsString()
  platform: string;

  @IsString()
  post_id: string;

  @IsOptional()
  @IsString()
  run_id?: string;

  @IsOptional()
  @IsString()
  session_id?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
