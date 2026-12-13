import React, { useState, useEffect, useMemo } from 'react';
import { FiAlertTriangle, FiCalendar, FiLoader, FiMail, FiSearch, FiTrash2 } from 'react-icons/fi';
import { fetchWithAuth } from '../../../utils/api';
import emptyPhoto from '../../../assets/about section .jpeg';

const AdminContacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState('');
  const [purging, setPurging] = useState(false);

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const data = await fetchWithAuth('/api/admin/contacts');
      setContacts(data.data || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const spamCount = useMemo(
    () => contacts.filter((contact) => contact.spam).length,
    [contacts],
  );

  const filteredContacts = useMemo(() => {
    return contacts.filter((contact) => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        contact.name?.toLowerCase().includes(searchLower) ||
        contact.email?.toLowerCase().includes(searchLower) ||
        contact.phone?.includes(searchLower) ||
        contact.subject?.toLowerCase().includes(searchLower) ||
        contact.message?.toLowerCase().includes(searchLower)
      );
    });
  }, [contacts, searchTerm]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const deleteOne = async (id) => {
    if (!window.confirm('Delete this enquiry?')) return;
    setBusyId(id);
    try {
      await fetchWithAuth(`/api/admin/contacts/${id}`, { method: 'DELETE' });
      setContacts((rows) => rows.filter((row) => row._id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const clearSpam = async () => {
    if (!spamCount) return;
    if (!window.confirm(`Remove ${spamCount} spam enquiries?`)) return;
    setPurging(true);
    try {
      await fetchWithAuth('/api/admin/contacts/spam', { method: 'DELETE' });
      await fetchContacts();
    } catch (err) {
      setError(err.message);
    } finally {
      setPurging(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-lg font-normal text-gray-900">Customer Inquiries</h1>
          <p className="text-gray-500 text-sm mt-1">View messages received from the Contact Us form</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {spamCount > 0 && (
            <button
              type="button"
              onClick={clearSpam}
              disabled={purging}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-50 text-red-700 text-sm font-normal hover:bg-red-100 disabled:opacity-60"
            >
              <FiTrash2 />
              {purging ? 'Clearing…' : `Clear spam (${spamCount})`}
            </button>
          )}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search messages..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent text-sm w-full sm:w-64"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex-1 flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center flex-1 py-20 text-gray-400">
            <FiLoader className="animate-spin text-4xl mb-4 text-[#1D4ED8]" />
            <p className="font-light">Loading inquiries...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center flex-1 py-20 text-red-500">
            <FiAlertTriangle className="text-4xl mb-4" />
            <p className="font-normal text-lg">{error}</p>
            <button
              onClick={fetchContacts}
              className="mt-4 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg font-light transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 py-16 text-gray-400">
            <div className="photo-frame h-32 w-52 mb-3">
              <img src={emptyPhoto} alt="" />
            </div>
            <span className="icon-circle mb-3"><FiMail /></span>
            <p className="font-normal text-lg text-gray-600">No messages found</p>
            <p className="text-sm mt-1">Try adjusting your search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-[11px] uppercase tracking-wider text-gray-500 font-normal">
                  <th className="p-3 pl-4">Date</th>
                  <th className="p-3">Sender Details</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3 w-1/3">Message</th>
                  <th className="p-3 pr-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredContacts.map((contact) => (
                  <tr key={contact._id} className={`hover:bg-blue-50/30 transition-colors ${contact.spam ? 'bg-red-50/40' : ''}`}>
                    <td className="p-3 pl-4 whitespace-nowrap">
                      <div className="font-light text-gray-900 text-[12px] flex items-center gap-2">
                        <FiCalendar className="text-gray-400" />
                        {formatDate(contact.createdAt)}
                      </div>
                      {contact.spam && (
                        <span className="mt-1 inline-flex text-[10px] font-normal uppercase tracking-wide text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                          Spam
                        </span>
                      )}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <div className="font-normal text-gray-900 text-[13px]">{contact.name}</div>
                      <div className="text-[11px] text-gray-500 mt-0.5">{contact.email}</div>
                      <div className="text-[11px] text-gray-500 mt-0.5">{contact.phone}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-normal text-[#1D4ED8] text-[13px]">{contact.subject}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-[12px] text-gray-700 leading-relaxed max-w-sm">
                        {contact.message}
                      </div>
                    </td>
                    <td className="p-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => deleteOne(contact._id)}
                        disabled={busyId === contact._id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-normal text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-50"
                      >
                        <FiTrash2 />
                        {busyId === contact._id ? '…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminContacts;
