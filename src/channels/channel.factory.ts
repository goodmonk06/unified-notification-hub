import { Injectable } from '@nestjs/common';
import { ChannelType, INotificationChannel } from './channel.interface';
import { EmailChannel } from './email.channel';
import { SlackChannel } from './slack.channel';
import { DiscordChannel } from './discord.channel';
import { LineChannel } from './line.channel';
import { WebhookChannel } from './webhook.channel';

@Injectable()
export class ChannelFactory {
  constructor(
    private readonly emailChannel: EmailChannel,
    private readonly slackChannel: SlackChannel,
    private readonly discordChannel: DiscordChannel,
    private readonly lineChannel: LineChannel,
    private readonly webhookChannel: WebhookChannel,
  ) {}

  getChannel(type: string): INotificationChannel {
    switch (type) {
      case ChannelType.EMAIL:
        return this.emailChannel;
      case ChannelType.SLACK:
        return this.slackChannel;
      case ChannelType.DISCORD:
        return this.discordChannel;
      case ChannelType.LINE:
        return this.lineChannel;
      case ChannelType.WEBHOOK:
        return this.webhookChannel;
      default:
        throw new Error(`Unsupported channel type: ${type}`);
    }
  }
}
