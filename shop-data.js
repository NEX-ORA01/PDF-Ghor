/* ===== PDF ঘর — ফরম্যাট শপের তথ্য (দাম, নাম, ক্যাটাগরি) — শুধু এই ফাইল বদলালেই শপ বদলাবে =====
   price  = টাকা (এখনকার দামগুলো শুধু নমুনা — নিজের দাম বসান)
   size   = ZIP-এর সাইজ KB-তে
   imgs   = প্রিভিউ ছবি কয়টা (০ হলে "প্রিভিউ শীঘ্রই"); ছবির নাম হবে /shop/preview/<id>-1.jpg, <id>-2.jpg ...
   soon:1 = ক্যাটাগরিতে এখনো পণ্য নেই, "শীঘ্রই আসছে" দেখাবে */
window.SHOP_DATA={
 cats:[
  {id:'typing',bn:'টাইপিং ফরম্যাট',en:'Typing formats'},
  {id:'photoshop',bn:'ফটোশপ',en:'Photoshop',soon:1},
  {id:'press',bn:'প্রিন্টিং প্রেস',en:'Printing press',soon:1},
  {id:'studio',bn:'ফটো স্টুডিও',en:'Photo studio',soon:1}
 ],
 bundles:[
  {id:'typing-all',cat:'typing',bn:'টাইপিং ফরম্যাট — সম্পূর্ণ বান্ডেল',en:'Typing formats — full bundle',price:400,imgs:0}
 ],
 items:[
  {id:'cash-memo',cat:'typing',bn:'ক্যাশ মেমো',en:'Cash Memo',size:269,price:30,imgs:0},
  {id:'cover-letter',cat:'typing',bn:'কভার লেটার',en:'Cover Letter',size:5047,price:30,imgs:0},
  {id:'cover-page',cat:'typing',bn:'কভার পেজ',en:'Cover Page',size:186,price:30,imgs:0},
  {id:'doctor-pad',cat:'typing',bn:'ডাক্তারের প্যাড',en:'Doctor Pad',size:114477,price:30,imgs:0},
  {id:'invitation-letter',cat:'typing',bn:'আমন্ত্রণ পত্র',en:'Invitation Letter',size:2020,price:30,imgs:0},
  {id:'job-offer-letter',cat:'typing',bn:'জব অফার লেটার',en:'Job Offer Letter',size:32,price:30,imgs:0},
  {id:'joining-letter',cat:'typing',bn:'জয়েনিং লেটার',en:'Joining Letter',size:90,price:30,imgs:0},
  {id:'money-receipt',cat:'typing',bn:'মানি রিসিট',en:'Money Receipt',size:31,price:30,imgs:0},
  {id:'experience-certificate',cat:'typing',bn:'অভিজ্ঞতা সনদপত্র',en:'Experience certificate',size:100,price:30,imgs:0},
  {id:'application',cat:'typing',bn:'আবেদন পত্র',en:'Application letters',size:356,price:30,imgs:0},
  {id:'birth-memorial',cat:'typing',bn:'জন্ম স্মরণিকা',en:'Birth memorial',size:3911,price:30,imgs:0},
  {id:'resignation-letter',cat:'typing',bn:'পদত্যাগ পত্র',en:'Resignation letter',size:62,price:30,imgs:0},
  {id:'testimonial-heir',cat:'typing',bn:'প্রত্যয়ন, চারিত্রিক সনদ ও ওয়ারিশ ফরম',en:'Testimonial, character certificate & heir forms',size:155,price:30,imgs:0},
  {id:'professional-cv',cat:'typing',bn:'প্রফেশনাল সিভি ডিজাইন',en:'Professional CV designs',size:154107,price:30,imgs:0},
  {id:'question-paper',cat:'typing',bn:'প্রশ্নপত্র',en:'Question papers',size:183,price:30,imgs:0},
  {id:'forms',cat:'typing',bn:'ফরম',en:'Forms',size:880,price:30,imgs:0},
  {id:'certificates',cat:'typing',bn:'সনদপত্র',en:'Certificates',size:249,price:30,imgs:0},
  {id:'admission-forms',cat:'typing',bn:'স্কুল কলেজ ভর্তি ফর্ম',en:'School & college admission forms',size:6982,price:30,imgs:0},
  {id:'school-syllabus',cat:'typing',bn:'স্কুল সিলেবাস',en:'School syllabus',size:1539,price:30,imgs:0},
  {id:'stamp-print',cat:'typing',bn:'স্ট্যাম্পে প্রিন্ট সংক্রান্ত ফরম্যাট',en:'Stamp-paper print formats',size:7153,price:30,imgs:0}
 ]
};
