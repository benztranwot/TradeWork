import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { placeBid, placeBidSchema, type PlaceBidInput } from "@/api/bids";
import { ApiError, describeError } from "@/api/client";
import type { JobDetails } from "@/api/jobs";
import { queryClient } from "@/api/queryClient";
import { useIdempotencyKey } from "@/api/useIdempotencyKey";
import { useAccessToken } from "@/auth/AuthContext";
import { formatBudget } from "@/jobs/format";
import {
  deleteDraftIfUnchanged,
  readDraft,
  useSaveDraft,
} from "@/ui/drafts";
import { Form } from "@/ui/Form";
import { FormTextField } from "@/ui/FormTextField";
import { useSubmitOnce } from "@/ui/useSubmitOnce";

import { bidsKey } from "./queries";

export function BidForm({ job }: { job: JobDetails }) {
  const jobId = job.id;
  const accessToken = useAccessToken();
  const draftKey = `bid-${jobId}`;
  const getIdempotencyKey = useIdempotencyKey(draftKey);
  const form = useForm<PlaceBidInput>({
    resolver: zodResolver(placeBidSchema),
    defaultValues: readDraft<PlaceBidInput>(draftKey) ?? {
      amount: "",
      estimatedDays: "",
      message: "",
    },
  });
  const { control, formState, handleSubmit, setError } = form;
  useSaveDraft(draftKey, form);

  const { mutateAsync } = useMutation({
    mutationFn: (input: PlaceBidInput) =>
      placeBid(accessToken, jobId, input, getIdempotencyKey),
    onMutate: () => readDraft(draftKey),
    onSuccess: (_bid, _input, sentDraft) =>
      deleteDraftIfUnchanged(draftKey, sentDraft),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: bidsKey(jobId) });
      }
    },
  });

  const submit = useSubmitOnce(
    handleSubmit(async (input) => {
      try {
        await mutateAsync(input, {
          onSuccess: (bid) => {
            queryClient.setQueryData(bidsKey(jobId), [bid]);
          },
        });
      } catch (error) {
        setError("root", { message: describeError(error) });
      }
    }),
  );

  return (
    <Form
      error={formState.errors.root?.message}
      isSubmitting={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Send bid"
    >
      <FormTextField
        control={control}
        hint={`The client's budget is ${formatBudget(job)}.`}
        inputMode="numeric"
        label="Your price ($)"
        name="amount"
      />
      <FormTextField
        control={control}
        inputMode="numeric"
        hint="Use 1 for anything up to a day."
        label="Days to finish"
        name="estimatedDays"
      />
      <FormTextField
        control={control}
        label="Message to the client"
        multiline
        name="message"
      />
    </Form>
  );
}
