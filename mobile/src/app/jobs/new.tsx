import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";

import { describeError } from "@/api/client";
import { postJob, postJobSchema, type PostJobInput } from "@/api/jobs";
import { queryClient } from "@/api/queryClient";
import { useIdempotencyKey } from "@/api/useIdempotencyKey";
import { useAccessToken } from "@/auth/AuthContext";
import { jobsKey } from "@/jobs/queries";
import { TradePicker } from "@/jobs/TradePicker";
import {
  deleteDraftIfUnchanged,
  readDraft,
  useSaveDraft,
} from "@/ui/drafts";
import { FormScreen } from "@/ui/FormScreen";
import { FormTextField } from "@/ui/FormTextField";
import { TextLink } from "@/ui/TextLink";
import { useSubmitOnce } from "@/ui/useSubmitOnce";

const draftKey = "job";

export default function PostJobScreen() {
  const accessToken = useAccessToken();
  const getIdempotencyKey = useIdempotencyKey(draftKey);
  const form = useForm<PostJobInput>({
    resolver: zodResolver(postJobSchema),
    defaultValues: readDraft<PostJobInput>(draftKey) ?? {
      title: "",
      description: "",
      budgetMin: "",
      budgetMax: "",
      zip: "",
    },
  });
  const { control, formState, handleSubmit, setError } = form;
  useSaveDraft(draftKey, form);

  const { mutateAsync } = useMutation({
    mutationFn: (input: PostJobInput) =>
      postJob(accessToken, input, getIdempotencyKey),
    onMutate: () => readDraft(draftKey),
    onSuccess: (_job, _input, sentDraft) => {
      deleteDraftIfUnchanged(draftKey, sentDraft);
      void queryClient.invalidateQueries({ queryKey: jobsKey });
    },
  });

  const submit = useSubmitOnce(
    handleSubmit(async (input) => {
      await mutateAsync(input, {
        onSuccess: (job) => {
          router.replace({ pathname: "/jobs/[id]", params: { id: job.id } });
        },
        onError: (error) => {
          setError("root", { message: describeError(error) });
        },
      }).catch(() => undefined);
    }),
  );

  return (
    <FormScreen
      error={formState.errors.root?.message}
      footer={
        <TextLink dismissTo href="/">
          Cancel
        </TextLink>
      }
      isSubmitting={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Post job"
      title="Post a job"
    >
      <Controller
        control={control}
        name="tradeId"
        render={({ field, fieldState }) => (
          <TradePicker
            error={fieldState.error?.message}
            focusRef={field.ref}
            onChange={field.onChange}
            value={field.value}
          />
        )}
      />
      <FormTextField control={control} label="Title" name="title" />
      <FormTextField
        control={control}
        label="Description"
        multiline
        name="description"
      />
      <FormTextField
        control={control}
        inputMode="numeric"
        hint="In whole dollars. A rough guess is fine."
        label="Minimum budget ($)"
        name="budgetMin"
      />
      <FormTextField
        control={control}
        inputMode="numeric"
        label="Maximum budget ($)"
        name="budgetMax"
      />
      <FormTextField
        autoComplete="postal-code"
        control={control}
        inputMode="numeric"
        label="ZIP code"
        name="zip"
      />
    </FormScreen>
  );
}
