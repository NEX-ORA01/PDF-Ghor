/* ===== PDF ঘর — ফরম্যাট শপের তথ্য — শুধু এই ফাইল বদলালেই শপ বদলাবে =====
   unit   = প্রতিটি ফাইলের দাম (টাকা)
   bundle = সব ফাইল একসাথে নিলে দাম
   items  = ফাইলের তালিকা (id অবশ্যই ইংরেজি ছোট হাতের ও অনন্য). নতুন ফাইল যোগ করতে একটি লাইন কপি করুন।
   cats   = ক্যাটাগরি; কোনো ক্যাটাগরিতে ফাইল না থাকলে সেটি দেখাবে না */
window.SHOP_DATA={
 unit:5, bundle:70, fmt:'MS Word (.docx)',
 cats:[
  {id:'typing',bn:'টাইপিং ফরম্যাট',en:'Typing formats'}
 ],
 items:[
  {id:'cash-memo',cat:'typing',bn:'ক্যাশ মেমো',en:'Cash Memo'},
  {id:'cover-letter',cat:'typing',bn:'কভার লেটার',en:'Cover Letter'},
  {id:'cover-page',cat:'typing',bn:'কভার পেজ',en:'Cover Page'},
  {id:'doctor-pad',cat:'typing',bn:'ডাক্তারের প্যাড',en:'Doctor Pad'},
  {id:'invitation-letter',cat:'typing',bn:'আমন্ত্রণ পত্র',en:'Invitation Letter'},
  {id:'job-offer-letter',cat:'typing',bn:'জব অফার লেটার',en:'Job Offer Letter'},
  {id:'joining-letter',cat:'typing',bn:'জয়েনিং লেটার',en:'Joining Letter'},
  {id:'money-receipt',cat:'typing',bn:'মানি রিসিট',en:'Money Receipt'},
  {id:'experience-certificate',cat:'typing',bn:'অভিজ্ঞতা সনদপত্র',en:'Experience certificate'},
  {id:'application',cat:'typing',bn:'আবেদন পত্র',en:'Application letters'},
  {id:'birth-memorial',cat:'typing',bn:'জন্ম স্মরণিকা',en:'Birth memorial'},
  {id:'resignation-letter',cat:'typing',bn:'পদত্যাগ পত্র',en:'Resignation letter'},
  {id:'testimonial-heir',cat:'typing',bn:'প্রত্যয়ন, চারিত্রিক সনদ ও ওয়ারিশ ফরম',en:'Testimonial, character certificate & heir forms'},
  {id:'professional-cv',cat:'typing',bn:'প্রফেশনাল সিভি ডিজাইন',en:'Professional CV designs'},
  {id:'question-paper',cat:'typing',bn:'প্রশ্নপত্র',en:'Question papers'},
  {id:'forms',cat:'typing',bn:'ফরম',en:'Forms'},
  {id:'certificates',cat:'typing',bn:'সনদপত্র',en:'Certificates'},
  {id:'admission-forms',cat:'typing',bn:'স্কুল কলেজ ভর্তি ফর্ম',en:'School & college admission forms'},
  {id:'school-syllabus',cat:'typing',bn:'স্কুল সিলেবাস',en:'School syllabus'},
  {id:'stamp-print',cat:'typing',bn:'স্ট্যাম্পে প্রিন্ট সংক্রান্ত ফরম্যাট',en:'Stamp-paper print formats'}
 ]
};
