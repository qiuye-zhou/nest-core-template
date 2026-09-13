import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator'

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  username!: string

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password!: string
}

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  username!: string

  @IsEmail()
  @IsOptional()
  email?: string

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password!: string

  @IsString()
  @IsOptional()
  avatar?: string
}

export class UserUpdateDto {
  @IsString()
  @IsOptional()
  name?: string

  @IsString()
  @IsOptional()
  introduce?: string

  @IsString()
  @IsOptional()
  avatar?: string

  @IsEmail()
  @IsOptional()
  mail?: string

  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string
}
