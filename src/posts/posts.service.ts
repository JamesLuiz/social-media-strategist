import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { analyticsToGenerateResult } from '../common/normalize-posts';

@Injectable()
export class PostsService {
  constructor(@InjectConnection() private readonly conn: Connection) {}

  private analytics() {
    return this.conn.collection('analytics');
  }

  private postHistory() {
    return this.conn.collection('post_history');
  }

  async getLatestRun(userId: string) {
    const doc = await this.analytics()
      .find({
        $or: [{ user_id: userId }, { session_id: userId }],
      })
      .sort({ timestamp: -1 })
      .limit(1)
      .next();
    if (!doc) return null;
    return analyticsToGenerateResult(doc as Record<string, unknown>);
  }

  async listAnalyticsRuns(userId: string, limit = 30) {
    const rows = await this.analytics()
      .find({
        $or: [{ user_id: userId }, { session_id: userId }],
      })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
    return rows.map((d) => analyticsToGenerateResult(d as Record<string, unknown>));
  }

  async getRun(userId: string, runId: string) {
    const doc = await this.analytics().findOne({ user_id: userId, run_id: runId });
    if (!doc) throw new NotFoundException('Run not found');
    return analyticsToGenerateResult(doc as Record<string, unknown>);
  }

  async listPostHistory(userId: string, limit = 100) {
    return this.postHistory()
      .find({ user_id: userId })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();
  }

  async markPosted(
    userId: string,
    body: {
      platform: string;
      post_id: string;
      run_id?: string;
      session_id?: string;
      notes?: string;
    },
  ) {
    const filter: Record<string, unknown> = {
      user_id: userId,
      platform: body.platform,
      $or: [{ post_id: body.post_id }, { id: body.post_id }],
    };
    if (body.run_id) filter.run_id = body.run_id;

    const res = await this.postHistory().updateMany(filter, {
      $set: {
        posted: true,
        posted_at: new Date().toISOString(),
        notes: body.notes ?? '',
      },
    });

    if (res.matchedCount === 0) {
      await this.postHistory().insertOne({
        user_id: userId,
        platform: body.platform,
        post_id: body.post_id,
        run_id: body.run_id ?? body.session_id ?? '',
        session_id: body.session_id ?? userId,
        posted: true,
        posted_at: new Date().toISOString(),
        notes: body.notes ?? '',
        created_at: new Date().toISOString(),
      });
    }

    return { success: true, matched: res.matchedCount, modified: res.modifiedCount };
  }
}
