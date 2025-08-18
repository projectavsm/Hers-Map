// src/pages/SignupPage.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { signupUser } from "../services/api";
import react from "react";  

// ✅ Validation Schema using Yup
const schema = yup.object().shape({
  name: yup.string().required("Name is required"),
  email: yup.string().email("Invalid email").required("Email is required"),
  password: yup
    .string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
  consent: yup.boolean().oneOf([true], "You must accept the privacy policy"),
});

export default function SignupPage() {
  const navigate = useNavigate();

  // ✅ Form and UI states
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // 👁 Show/hide password state

  // ✅ React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });

  // ✅ Handle form submit
  const onSubmit = async (data) => {
    setServerError("");
    setSuccess("");
    setLoading(true);
    try {
      await signupUser(data);
      setSuccess("Account created successfully! Redirecting to login...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setServerError(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-pink-50 px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full max-w-md bg-white p-8 shadow-xl rounded-2xl"
      >
        <h2 className="text-2xl font-bold mb-6 text-center text-pink-600">
          Sign Up
        </h2>

        {/* ✅ Display server errors or success messages */}
        {serverError && <div className="text-red-600 mb-3">{serverError}</div>}
        {success && <div className="text-green-600 mb-3">{success}</div>}

        {/* ✅ Full Name */}
        <input
          type="text"
          placeholder="Full Name"
          {...register("name")}
          className="w-full mb-1 px-4 py-2 border rounded focus:outline-pink-400"
        />
        {errors.name && <p className="text-red-500 text-sm mb-3">{errors.name.message}</p>}

        {/* ✅ Email */}
        <input
          type="email"
          placeholder="Email Address"
          {...register("email")}
          className="w-full mb-1 px-4 py-2 border rounded focus:outline-pink-400"
        />
        {errors.email && <p className="text-red-500 text-sm mb-3">{errors.email.message}</p>}

        {/* ✅ Password with Show/Hide Toggle */}
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"} // toggle input type
            placeholder="Password"
            {...register("password")}
            className="w-full mb-1 px-4 py-2 border rounded pr-10 focus:outline-pink-400"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)} // toggle visibility state
            className="absolute inset-y-0 right-0 px-3 text-gray-600"
            tabIndex={-1} // prevents tab focus
          >
            {showPassword ? "🙈" : "👁"}
          </button>
        </div>
        {errors.password && <p className="text-red-500 text-sm mb-3">{errors.password.message}</p>}

        {/* ✅ Privacy Policy Consent */}
        <label className="flex items-center mb-4 text-sm">
          <input
            type="checkbox"
            {...register("consent")}
            className="mr-2"
          />
          I agree to the{" "}
          <a href="/privacy" className="underline text-pink-500 ml-1">
            privacy policy
          </a>
          .
        </label>
        {errors.consent && <p className="text-red-500 text-sm mb-3">{errors.consent.message}</p>}

        {/* ✅ Submit Button */}
        <button
          type="submit"
          className="w-full bg-pink-500 text-white py-2 rounded hover:bg-pink-600 transition flex items-center justify-center"
          disabled={loading}
        >
          {loading && (
            <svg
              className="animate-spin h-5 w-5 mr-2 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
          )}
          {loading ? "Signing Up..." : "Sign Up"}
        </button>

        {/* ✅ Login redirect */}
        <p className="mt-4 text-center text-sm">
          Already have an account?{" "}
          <a href="/login" className="text-pink-500 underline">
            Login here
          </a>
          .
        </p>
      </form>
    </div>
  );
}
