import React, { useState } from "react";

// This is a minimal version; extend as needed for real data handling!
export default function AddLocationPage() {
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: Replace this with a real POST request to your backend
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="p-4 bg-green-50 rounded shadow text-green-700">
          Thank you for contributing! Your location suggestion has been received.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-pink-50 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white p-8 shadow-xl rounded-2xl"
      >
        <h2 className="text-2xl font-bold mb-6 text-center text-pink-600">
          Add a Resource Location
        </h2>
        <input
          type="text"
          placeholder="Location Name"
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full mb-2 px-4 py-2 border rounded"
          required
        />
        <input
          type="text"
          placeholder="Type (Pads, Tampons, etc.)"
          value={type}
          onChange={e => setType(e.target.value)}
          className="w-full mb-2 px-4 py-2 border rounded"
          required
        />
        <input
          type="text"
          placeholder="Address/Details"
          value={address}
          onChange={e => setAddress(e.target.value)}
          className="w-full mb-2 px-4 py-2 border rounded"
          required
        />
        <textarea
          placeholder="Notes (optional)"
          value={note}
          onChange={e => setNote(e.target.value)}
          className="w-full mb-3 px-4 py-2 border rounded"
        />
        <button
          type="submit"
          className="w-full bg-pink-500 text-white py-2 rounded hover:bg-pink-600 transition font-semibold"
        >
          Submit Location
        </button>
      </form>
    </div>
  ); 
}
  