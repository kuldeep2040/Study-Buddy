// Enter the invite code a student created → you're their supporter straight away (no waiting).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { redeemInvite } from '../../api/links.js';
import { getFormErrors } from '../../api/client.js';
import FormMessage from '../ui/FormMessage.jsx';

export default function LinkStudentForm({ onLinked, onSubmitting }) {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    onSubmitting?.(); // lets the page clear an old success message
    setSubmitting(true);
    setError('');
    try {
      const result = await redeemInvite(code); // { linkId, status: 'active', telegramConnected, student }
      setCode('');
      onLinked(result);
    } catch (err) {
      const { formError, fieldErrors } = getFormErrors(err);
      // 403 = the website is already new, the server still the old one (a deploy takes a few minutes).
      setError(err.response?.status === 403 ? 'We’re just updating the app. Please try again in a few minutes.' : fieldErrors.code || formError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="link-student">
      <VStack gap={3}>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <TextInput
              label="Invite code"
              htmlName="code"
              placeholder="ABCD-EFGH"
              autoComplete="off"
              autoCapitalize="characters"
              hasAutoCorrect={false}
              hasSpellCheck={false}
              maxLength={12}
              value={code}
              onChange={setCode}
            />
          </div>
          <Button type="submit" variant="primary" isLoading={submitting} isDisabled={!code.trim()} label="Link" />
        </div>
        <FormMessage text={error} />
      </VStack>
    </form>
  );
}
