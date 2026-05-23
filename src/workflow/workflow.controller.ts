import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkflowService } from './workflow.service';

@Controller('workflow')
@UseGuards(JwtAuthGuard)
export class WorkflowController {
  constructor(private readonly workflow: WorkflowService) {}

  @Post('generate')
  generate(@Req() req: { user: { user_id: string } }) {
    return this.workflow.socialChat(req.user.user_id, {
      action: 'generate_posts',
    });
  }

  @Post('chat')
  chat(
    @Req() req: { user: { user_id: string } },
    @Body() body: { message?: string },
  ) {
    return this.workflow.socialChat(req.user.user_id, {
      message: body.message ?? '',
    });
  }
}
