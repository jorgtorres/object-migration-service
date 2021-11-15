FROM node:14.16-alpine
COPY init.sh /init.sh
RUN mkdir -p /usr/app
WORKDIR /usr/app
COPY . .
RUN apk --no-cache add openjdk11 --repository=http://dl-cdn.alpinelinux.org/alpine/edge/community
RUN apk update
RUN apk add openjdk11
RUN which java
RUN java --version
ENV JAVA_HOME=/usr/lib/jvm/java-11-openjdk
ENV PATH="$JAVA_HOME/bin:${PATH}"  

RUN echo $PATH
RUN chown -R $(whoami) /root
RUN chown -R $(whoami) /usr/local/
RUN npm install
RUN npm install -g sonarqube-scanner
#RUN sonar-scanner --version
RUN npm run build
RUN apk --no-cache add curl unzip
RUN curl -O https://binaries.sonarsource.com/Distribution/sonar-scanner-cli/sonar-scanner-cli-4.5.0.2216-linux.zip
RUN mkdir -p /root/.sonar/native-sonar-scanner
RUN unzip sonar-scanner-cli-4.5.0.2216-linux.zip -d /root/.sonar/native-sonar-scanner
RUN sed -i 's/use_embedded_jre=true/use_embedded_jre=false/g' /root/.sonar/native-sonar-scanner/sonar-scanner-4.5.0.2216-linux/bin/sonar-scanner
RUN chown -R $(whoami) /root/.sonar/
RUN npm run test
RUN chmod 755 /root/.sonar/native-sonar-scanner/sonar-scanner-4.5.0.2216-linux/jre/bin/java
RUN sonar-scanner -Dsonar.host.url=https://sonar.highroads.com/ -Dsonar.login=48674134da347b93bdd7c7e1819d2deed1de2c38 -Dsonar.dynamicAnalysis=reuseReports -Dsonar.javascript.lcov.reportPath=coverage/lcov.info
EXPOSE 8080
ENTRYPOINT ["sh", "/init.sh"]
EXPOSE 8080
#CMD npm run start:prod
