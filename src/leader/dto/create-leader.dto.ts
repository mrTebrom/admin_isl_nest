import { IsInt, Min } from 'class-validator';

export class CreateLeaderDto {
  @IsInt()
  @Min(1)
  productId: number;
  @IsInt()
  @Min(1)
  order: number;
}
