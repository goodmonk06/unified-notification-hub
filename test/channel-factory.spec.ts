import { Test, TestingModule } from '@nestjs/testing';
import { ChannelFactory } from '../src/channels/channel.factory';
import { EmailChannel } from '../src/channels/email.channel';
import { SlackChannel } from '../src/channels/slack.channel';
import { DiscordChannel } from '../src/channels/discord.channel';
import { LineChannel } from '../src/channels/line.channel';
import { WebhookChannel } from '../src/channels/webhook.channel';
import { ChannelType } from '../src/channels/channel.interface';

describe('ChannelFactory', () => {
  let factory: ChannelFactory;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelFactory,
        EmailChannel,
        SlackChannel,
        DiscordChannel,
        LineChannel,
        WebhookChannel,
      ],
    }).compile();

    factory = module.get<ChannelFactory>(ChannelFactory);
  });

  it('should return EmailChannel for email type', () => {
    const channel = factory.getChannel(ChannelType.EMAIL);
    expect(channel).toBeInstanceOf(EmailChannel);
  });

  it('should return SlackChannel for slack type', () => {
    const channel = factory.getChannel(ChannelType.SLACK);
    expect(channel).toBeInstanceOf(SlackChannel);
  });

  it('should return DiscordChannel for discord type', () => {
    const channel = factory.getChannel(ChannelType.DISCORD);
    expect(channel).toBeInstanceOf(DiscordChannel);
  });

  it('should return LineChannel for line type', () => {
    const channel = factory.getChannel(ChannelType.LINE);
    expect(channel).toBeInstanceOf(LineChannel);
  });

  it('should return WebhookChannel for webhook type', () => {
    const channel = factory.getChannel(ChannelType.WEBHOOK);
    expect(channel).toBeInstanceOf(WebhookChannel);
  });

  it('should throw error for unsupported channel type', () => {
    expect(() => factory.getChannel('unsupported' as any)).toThrow(
      'Unsupported channel type: unsupported',
    );
  });
});
