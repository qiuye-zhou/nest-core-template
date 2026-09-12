import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common'
import { compareSync } from 'bcryptjs'
import { ReturnModelType } from '@typegoose/typegoose'
import { ModuleRef } from '@nestjs/core'

import { AuthService } from '../auth/auth.service'
import { InjectModel } from '~/transformers/model.transformer'
import { UserDocument, UserModel } from './user.model'
import { sleep } from '~/utils/tool.util'

@Injectable()
export class UserService {
  constructor(
    @InjectModel(UserModel)
    private readonly userModel: ReturnModelType<typeof UserModel>,
    private readonly authservice: AuthService,
    private readonly moduleRef: ModuleRef,
  ) {}

  public async findById(id: string) {
    return await this.userModel.findById(id).lean()
  }

  public async findByUsername(username: string) {
    return await this.userModel.findOne({ username }).select('+password')
  }

  async hasUser(username: string) {
    return !!(await this.userModel.countDocuments({ username }))
  }

  async createUser(
    model: Pick<UserModel, 'username' | 'name' | 'password'> &
      Partial<Pick<UserModel, 'introduce' | 'avatar' | 'mail'>>,
  ) {
    const exists = await this.hasUser(model.username)
    if (exists) {
      throw new BadRequestException('用户名已存在')
    }

    const res = await this.userModel.create({ ...model })
    const token = await this.authservice.jwtServicePublic.sign(res.id)
    return { token, username: res.username }
  }

  async login(username: string, password: string) {
    const user = await this.userModel.findOne({ username }).select('+password')
    if (!user) {
      await sleep(3000)
      throw new ForbiddenException('用户名不正确')
    }
    if (!compareSync(password, user.password)) {
      await sleep(3000)
      throw new ForbiddenException('密码不正确')
    }

    return user
  }

  /**
   * 记录登陆的 (ip, 时间)
   */
  async recordFootstep(ip: string, userId: string): Promise<Record<string, Date | string>> {
    const user = await this.userModel.findById(userId)
    if (!user) {
      throw new BadRequestException('用户不存在')
    }
    const PrevFootstep = {
      lastLoginTime: user.lastLoginTime?.toString() || new Date(1600000000000),
      lastLoginIp: user.lastLoginIp || null,
    }
    await user.updateOne({
      lastLoginTime: new Date(),
      lastLoginIp: ip,
    })

    Logger.warn(`已登录，IP: ${ip}`, 'user')
    return PrevFootstep as any
  }

  /**
   * 修改用户信息
   */
  async updateUserData(user: UserDocument, data: Partial<UserModel>) {
    const { password } = data
    const docum = { ...data }

    if (password !== undefined) {
      const { _id } = user
      const currentUser = await this.userModel
        .findById(_id)
        .select('+password')
      if (!currentUser) {
        throw new BadRequestException('用户不存在')
      }
      const isSame = compareSync(password, currentUser.password)
      if (isSame) {
        throw new UnprocessableEntityException('密码可不能和原来的一样哦!')
      }
      await this.authservice.jwtServicePublic.revokeAll()
    }
    const result = await this.userModel.updateOne({ _id: user._id }, docum)

    return result
  }

  signout(token: string) {
    return this.authservice.jwtServicePublic.revokeToken(token)
  }
}
