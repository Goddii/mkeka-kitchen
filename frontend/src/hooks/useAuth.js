import { useAuth as useAuthContext } from "../context/AuthContext";

/** Convenience hook: useAuth() from anywhere in the tree. */
export const useAuth = useAuthContext;
