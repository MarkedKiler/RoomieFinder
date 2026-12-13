const express = require('express');
const {body} = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const {verifyToken} = require('../middlewares/auth.middleware');
const {requireRole} = require('../middlewares/role.middleware');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const router = express.Router();
router.post('/generate-description', verifyToken, requireRole('landlord','admin'), [
  body('title').isString().trim().isLength({min:5,max:200}),
  body('price').isFloat({gt:0}),
  body('area').isFloat({gt:0,max:1000}),
  body('district').isString().trim().isLength({min:1,max:100}),
  body('amenities').optional().isArray({max:30}),
  body('amenities.*').optional().isString().isLength({max:80}),
],validate,asyncHandler(async(req,res)=>{
  const key=process.env.GEMINI_API_KEY;
  if(!key) throw new ApiError(503,'AI chưa được cấu hình trên server; bạn vẫn có thể tự nhập mô tả');
  const {title,price,area,district,amenities=[]}=req.body;
  const prompt=`Viết mô tả tin đăng phòng trọ bằng tiếng Việt, tối đa 140 từ, trung thực, không bịa thông tin, không hứa hẹn tiện ích chưa cung cấp. Không dùng markdown.
Tiêu đề: ${title}
Giá: ${price} VNĐ/tháng
Diện tích: ${area} m²
Khu vực: ${district}
Tiện ích: ${amenities.join(', ') || 'chưa xác định'}`;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try {
    const model=process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
      method:'POST',signal:controller.signal,
      headers:{'Content-Type':'application/json','x-goog-api-key':key},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.55,maxOutputTokens:400}})
    });
    if(!response.ok) throw new ApiError(502,'AI đang bận hoặc hết hạn mức sử dụng');
    const result=await response.json();
    const description=result.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();
    if(!description) throw new ApiError(502,'AI không trả về nội dung');
    res.json({success:true,data:{description:description.slice(0,3000)}});
  } catch(error) {
    if(error.name==='AbortError') throw new ApiError(504,'AI phản hồi quá thời gian');
    if(error instanceof ApiError) throw error;
    throw new ApiError(502,'Không kết nối được dịch vụ AI');
  } finally {clearTimeout(timeout);}
}));
module.exports=router;
