I need you to create the node server, running at port 8080, connect to the postgres db defined in docker-compose.yaml

This is the payment server. List of feature:
- Create payment link and call back API to frontend to notify. User will POST create payment rq, server send back the payment link confirm, user scan the link (QR code) or call to the link. After that, return the success message 
- Manage payment in the postgres db
- DB schema just need to be simple. Account sender, Account receiver, amount (always VND), created at.
- Check the account's balance, View transaction history
- README