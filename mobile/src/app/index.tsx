import { useAuth } from "@/auth/AuthContext";
import { JobFeed } from "@/jobs/JobFeed";
import { MyJobs } from "@/jobs/MyJobs";

export default function HomeScreen() {
  const { session } = useAuth();

  if (!session) {
    return null;
  }

  return session.user.role === "Client" ? <MyJobs /> : <JobFeed />;
}
