CREATE INDEX "prayer_requests_email_idx" ON "prayer_requests"("email");

CREATE INDEX "contact_messages_email_idx" ON "contact_messages"("email");

CREATE INDEX "event_registrations_event_id_email_idx" ON "event_registrations"("event_id", "email");

CREATE INDEX "event_registrations_event_id_phone_idx" ON "event_registrations"("event_id", "phone");
