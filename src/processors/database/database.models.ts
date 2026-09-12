import { UserModel } from '~/modules/user/user.model'
import { getProviderByTypegooseClass } from '~/transformers/model.transformer'

export const datebaseModules = [UserModel].map((module) =>
  getProviderByTypegooseClass(module),
)
