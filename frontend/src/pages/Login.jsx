import { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa";

import {
    FiSmartphone,
    FiLink,
    FiEye,
    FiEyeOff,
    FiX
} from "react-icons/fi";

import { mockUser } from "../mockData";
import "./Auth.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    function unavailable(feature) {
        setMessage(`${feature} is not available yet`);
    }

    function handleLogin(e) {
        e.preventDefault();
        setMessage("");

        if (
            (email.trim() === mockUser.email ||
             email.trim() === mockUser.username) &&
            password === "Demo123"
        ) {
            sessionStorage.setItem("token", "demo-token");

            sessionStorage.setItem(
                "demoUser",
                JSON.stringify(mockUser)
            );

            window.location.href = "/profile";
        } else {
            setMessage("Invalid email, username or password");
        }
    }

    return (
        <div className="auth-overlay">

            <div className="auth-container">

                <button
                    type="button"
                    className="auth-close"
                    aria-label="Close"
                    onClick={() => window.location.href = "/"}
                >
                    <FiX />
                </button>

                <h2>Log In</h2>

                <p className="auth-description">
                    Welcome back! Log in to join communities
                    and be part of the conversation.
                </p>

                <div className="social-buttons">

                    <button
                        type="button"
                        className="social-button"
                        onClick={() => unavailable("Phone login")}
                    >
                        <span className="social-icon">
                            <FiSmartphone size={20} />
                        </span>

                        Continue with phone number
                    </button>

                    <button
                        type="button"
                        className="social-button"
                        onClick={() => unavailable("Google login")}
                    >
                        <span className="social-icon">
                            <FcGoogle size={22} />
                        </span>

                        Continue with Google
                    </button>

                    <button
                        type="button"
                        className="social-button"
                        onClick={() => unavailable("Apple login")}
                    >
                        <span className="social-icon">
                            <FaApple size={22} />
                        </span>

                        Continue with Apple
                    </button>

                    <button
                        type="button"
                        className="social-button"
                        onClick={() => unavailable("Email link")}
                    >
                        <span className="social-icon">
                            <FiLink size={20} />
                        </span>

                        Email me a one-time link
                    </button>

                </div>

                <div className="auth-divider">
                    OR
                </div>

                <form onSubmit={handleLogin}>

                    <input
                        type="text"
                        placeholder="Email or username *"
                        aria-label="Email or username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <div className="password-field">

                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Password *"
                            aria-label="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? (
                                <FiEyeOff size={20} />
                            ) : (
                                <FiEye size={20} />
                            )}
                        </button>

                    </div>

                    <div className="auth-footer">

                        <span
                            className="auth-link"
                            onClick={() => unavailable("Password reset")}
                        >
                            Forgot password?
                        </span>

                        <p>
                            New to Reddit?{" "}
                            <a href="/register">Sign Up</a>
                        </p>

                    </div>

                    <p className="auth-message">
                        {message}
                    </p>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={!email.trim() || !password}
                    >
                        Log In
                    </button>

                </form>

            </div>

        </div>
    );
}

export default Login;