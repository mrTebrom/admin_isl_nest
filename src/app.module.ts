import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RolesModule } from './roles/roles.module';
import { PrismaModule } from './prisma/prisma.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { UploadsModule } from './uploads/uploads.module';
import { ConfigModule } from '@nestjs/config';
import { ProductModule } from './product/product.module';
import { BrandsModule } from './brands/brands.module';
import { SlidersModule } from './sliders/sliders.module';
import { LeaderModule } from './leader/leader.module';
import { AttributesModule } from './attributes/attributes.module';
import { TelegramModule } from './telegram/telegram.module';
import { OrdersModule } from './orders/orders.module';
import { GlobalDiscontModule } from './global-discont/global-discont.module';

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot(),
    RolesModule,
    UserModule,
    AuthModule,
    CategoriesModule,
    UploadsModule,
    ProductModule,
    BrandsModule,
    SlidersModule,
    LeaderModule,
    AttributesModule,
    TelegramModule,
    OrdersModule,
    GlobalDiscontModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
