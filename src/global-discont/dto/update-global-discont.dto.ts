import { PartialType } from '@nestjs/mapped-types';
import { CreateGlobalDiscontDto } from './create-global-discont.dto';

export class UpdateGlobalDiscontDto extends PartialType(
  CreateGlobalDiscontDto,
) {}
