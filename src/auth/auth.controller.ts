import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegistrationDto } from './dto/register-auth.dto';
import { AuthorizationDto } from './dto/authorization-role.dto';
import { Response, Request } from 'express';
import { CurrentUser } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

const REFRESH_COOKIE = 'refreshToken';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setRefreshCookie(res: Response, token: string) {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', // при другом домене фронта: 'none' + secure: true
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  @Post('register')
  async registration(@Body() dto: RegistrationDto, @Res() res: Response) {
    const data = await this.authService.registration(dto);
    // достаём refresh и прячем в cookie
    const { refreshToken, accessToken, user } = data;
    this.setRefreshCookie(res, refreshToken);
    // В ОТВЕТ ТОЛЬКО access
    return res.json({ user, accessToken });
  }

  @Post('login')
  async login(@Body() dto: AuthorizationDto, @Res() res: Response) {
    const data = await this.authService.login(dto);
    const { refreshToken, accessToken, user } = data;
    this.setRefreshCookie(res, refreshToken);
    // В ОТВЕТ ТОЛЬКО access
    return res.json({ user, accessToken, message: 'Успешный вход' });
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (refreshToken) {
      await this.authService.exit(refreshToken);
      res.clearCookie(REFRESH_COOKIE, { path: '/' });
    }
    return res.json({ success: true });
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) {
      return res.status(401).json({ message: 'Нет refresh-токена' });
    }
    const data = await this.authService.refresh(refreshToken);
    const { refreshToken: newRefresh, accessToken, user } = data;
    this.setRefreshCookie(res, newRefresh);
    // В ОТВЕТ ТОЛЬКО access
    return res.json({ user, accessToken });
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: { id: number }) {
    console.log('me', user);
    return this.authService.findByUser(user.id);
  }
}
