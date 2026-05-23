import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MarkPostedDto } from './dto/mark-posted.dto';
import { PostsService } from './posts.service';

@Controller('posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Get('latest')
  latest(@Req() req: { user: { user_id: string } }) {
    return this.posts.getLatestRun(req.user.user_id);
  }

  @Get('runs')
  runs(@Req() req: { user: { user_id: string } }) {
    return this.posts.listAnalyticsRuns(req.user.user_id);
  }

  @Get('runs/:runId')
  run(
    @Req() req: { user: { user_id: string } },
    @Param('runId') runId: string,
  ) {
    return this.posts.getRun(req.user.user_id, runId);
  }

  @Get('history')
  history(@Req() req: { user: { user_id: string } }) {
    return this.posts.listPostHistory(req.user.user_id);
  }

  @Post('mark-posted')
  markPosted(
    @Req() req: { user: { user_id: string } },
    @Body() dto: MarkPostedDto,
  ) {
    return this.posts.markPosted(req.user.user_id, dto);
  }
}
