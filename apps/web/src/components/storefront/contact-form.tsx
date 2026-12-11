'use client';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CONTACT } from '@/data/theme.config';
import { useCreatePublicContactMessage } from '@/hooks/service-hooks/useContactMessageService';
import { zodResolver } from '@/lib/zod-resolver';
import { contactMessageFields, CreateContactMessageModel } from '@cms/types';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

type ContactFormValues = {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
};

/**
 * The public contact form. It posts to the unauthenticated endpoint, which also hands back a
 * form token used to unlock CMS pages gated behind "submit the contact form" - that token is
 * stored by the page renderer, so nothing extra is needed here.
 *
 * On success the form is replaced by a confirmation rather than cleared, so a visitor cannot
 * resubmit the same message by hitting the button twice.
 */
export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const { mutateAsync, isPending } = useCreatePublicContactMessage();

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactMessageFields),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      await mutateAsync(values as CreateContactMessageModel);
      setSent(true);
    } catch {
      // HttpService surfaces the API's message; this is the fallback when the request never landed.
      toast.error('Could not send your message. Please try again.');
    }
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-border/70 bg-card p-8 shadow-sm sm:p-10">
        <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h2 className="mt-5 text-xl font-extrabold tracking-tight text-foreground">{CONTACT.form.successTitle}</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{CONTACT.form.successBody}</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-extrabold tracking-tight text-foreground">{CONTACT.form.title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{CONTACT.form.body}</p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your name</FormLabel>
                  <FormControl>
                    <Input placeholder="Jane Doe" autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="you@example.com" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Phone <span className="font-normal text-muted-foreground">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="+91 0123 456 789" autoComplete="tel" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="What is this about?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Message</FormLabel>
                <FormControl>
                  <Textarea rows={6} placeholder="Tell us a little more..." className="resize-y" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={isPending} className="h-11 w-full gap-2 rounded-xl sm:w-auto sm:px-7">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isPending ? 'Sending...' : CONTACT.form.cta}
          </Button>
        </form>
      </Form>
    </div>
  );
}
