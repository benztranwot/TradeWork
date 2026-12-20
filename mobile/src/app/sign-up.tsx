import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { signUpSchema, type SignUpInput } from "@/api/auth";
import { describeError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AuthIntro } from "@/auth/AuthIntro";
import { FormScreen } from "@/ui/FormScreen";
import { FormTextField } from "@/ui/FormTextField";
import { RolePicker } from "@/ui/RolePicker";
import { TextLink } from "@/ui/TextLink";
import { useSubmitOnce } from "@/ui/useSubmitOnce";

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const { control, formState, handleSubmit, setError } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: "", email: "", password: "" },
  });

  const submit = useSubmitOnce(
    handleSubmit(async (input) => {
      try {
        await signUp(input);
      } catch (error) {
        setError("root", { message: describeError(error) });
      }
    }),
  );

  return (
    <FormScreen
      error={formState.errors.root?.message}
      footer={
        <TextLink href="/sign-in" replace>
          Already have an account? Sign in
        </TextLink>
      }
      intro={<AuthIntro />}
      isSubmitting={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Create account"
      title="Create an account"
    >
      <Controller
        control={control}
        name="role"
        render={({ field, fieldState }) => (
          <RolePicker
            error={fieldState.error?.message}
            focusRef={field.ref}
            onChange={field.onChange}
            value={field.value}
          />
        )}
      />
      <FormTextField
        autoComplete="name"
        control={control}
        label="Name"
        name="displayName"
      />
      <FormTextField
        autoCapitalize="none"
        autoComplete="email"
        control={control}
        inputMode="email"
        label="Email"
        name="email"
      />
      <FormTextField
        autoComplete="new-password"
        control={control}
        label="Password (at least 12 characters)"
        name="password"
        onSubmitEditing={() => void submit()}
        secureTextEntry
      />
    </FormScreen>
  );
}
